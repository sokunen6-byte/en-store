import React, { useState, useEffect, useRef, useCallback } from "react";
import { X, QrCode, CheckCircle2, Clock, RefreshCw, ShieldCheck, AlertCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import api from "../../services/api";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./BakongQRModal.module.css";

const VERIFY_INTERVAL_MS = 3000;
const SUCCESS_DELAY_MS = 1000;

function formatAmount(amount, currency = "USD") {
  const numeric = Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric.toFixed(2) : "0.00";
  return String(currency || "USD").toUpperCase() === "USD"
    ? `$${safeValue}`
    : `${String(currency).toUpperCase()} ${safeValue}`;
}

export default function BakongQRModal({
  isOpen,
  onClose,
  onPaid,
  billingAddressId,
  shippingAddressId,
  totalAmount = 0,
}) {
  const { t } = useTranslation();
  const tRef = useRef(t);
  const onCloseRef = useRef(onClose);
  const onPaidRef = useRef(onPaid);

  const [phase, setPhase] = useState("creating"); // creating | pending | paid | expired | error
  const [intent, setIntent] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  const phaseRef = useRef(phase);
  const intentRef = useRef(intent);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    tRef.current = t;
    onCloseRef.current = onClose;
    onPaidRef.current = onPaid;
    phaseRef.current = phase;
    intentRef.current = intent;
    isOpenRef.current = isOpen;
  });

  const createSeqRef = useRef(0);
  const verifyingRef = useRef(false);
  const completedRef = useRef(false);
  const onPaidTimerRef = useRef(null);

  const finishPaid = useCallback((data) => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIntent(data);
    setPhase("paid");
    if (onPaidTimerRef.current) clearTimeout(onPaidTimerRef.current);
    onPaidTimerRef.current = setTimeout(() => {
      onPaidTimerRef.current = null;
      onPaidRef.current?.(data);
    }, SUCCESS_DELAY_MS);
  }, []);

  const createPayment = useCallback(async () => {
    if (!billingAddressId || !shippingAddressId) {
      setIntent(null);
      setPhase("error");
      setError(tRef.current("bakong.missingAddress"));
      return;
    }

    const seq = ++createSeqRef.current;
    completedRef.current = false;
    verifyingRef.current = false;
    setPhase("creating");
    setIntent(null);
    setError(null);
    setNotice(null);
    setVerifying(false);
    setTimeLeft(0);

    try {
      const res = await api.post("/payments/khqr/", {
        billing_address_id: billingAddressId,
        shipping_address_id: shippingAddressId,
      });
      const data = res.data;

      // The dialog was closed or a newer QR was requested while this call was in flight.
      if (seq !== createSeqRef.current || !isOpenRef.current) {
        if (data?.reference) {
          api.post(`/payments/khqr/${data.reference}/cancel/`).catch(() => {});
        }
        return;
      }

      if (data.status === "paid" && data.order_id) {
        finishPaid(data);
        return;
      }

      setIntent(data);
      setTimeLeft(Math.max(0, Number(data.expires_in) || 0));
      setPhase(data.status === "expired" ? "expired" : "pending");
    } catch (err) {
      if (seq !== createSeqRef.current || !isOpenRef.current) return;
      setPhase("error");
      setError(
        err.response?.status === 503
          ? tRef.current("bakong.unavailable")
          : err.response?.data?.error || tRef.current("bakong.createFailed")
      );
    }
  }, [billingAddressId, shippingAddressId, finishPaid]);

  // Start a fresh KHQR payment whenever the dialog opens (or the address changes).
  useEffect(() => {
    if (!isOpen) {
      createSeqRef.current += 1;
      if (onPaidTimerRef.current) {
        clearTimeout(onPaidTimerRef.current);
        onPaidTimerRef.current = null;
      }
      return;
    }
    completedRef.current = false;
    const startTimer = setTimeout(() => {
      if (isOpenRef.current) createPayment();
    }, 0);
    return () => clearTimeout(startTimer);
  }, [isOpen, createPayment]);

  // Stop any in-flight updates after unmount.
  useEffect(() => {
    return () => {
      createSeqRef.current += 1;
      if (onPaidTimerRef.current) {
        clearTimeout(onPaidTimerRef.current);
        onPaidTimerRef.current = null;
      }
    };
  }, []);

  // Countdown synced to the server-provided expiry timestamp.
  useEffect(() => {
    if (!isOpen || phase !== "pending" || !intent?.expires_at) return;

    const tick = () => {
      const expiresAt = new Date(intent.expires_at).getTime();
      if (!Number.isFinite(expiresAt)) return;
      const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) setPhase("expired");
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [isOpen, phase, intent]);

  const verifyPayment = useCallback(async (manual = false) => {
    const current = intentRef.current;
    if (
      !current?.reference ||
      verifyingRef.current ||
      completedRef.current ||
      !isOpenRef.current ||
      phaseRef.current !== "pending"
    ) {
      return;
    }

    verifyingRef.current = true;
    if (manual) {
      setVerifying(true);
      setError(null);
      setNotice(null);
    }

    try {
      const res = await api.post(
        `/payments/khqr/${current.reference}/verify/`,
        current?.demo_mode ? { demo_confirm: true } : {}
      );
      const data = res.data;
      if (completedRef.current || !isOpenRef.current) return;

      if (data.status === "paid" && data.order_id) {
        finishPaid(data);
      } else if (data.status === "expired") {
        setIntent(data);
        setNotice(null);
        setPhase("expired");
      } else if (data.status === "failed") {
        setIntent(data);
        setNotice(null);
        setPhase("error");
        setError(tRef.current("bakong.verifyFailed"));
      } else {
        setIntent(data);
        setNotice(manual ? tRef.current("bakong.notPaidYet") : null);
      }
    } catch (err) {
      if (manual && isOpenRef.current) {
        setNotice(null);
        setError(
          err.response?.status === 503
            ? tRef.current("bakong.unavailable")
            : tRef.current("bakong.verifyFailed")
        );
      }
    } finally {
      verifyingRef.current = false;
      if (manual && isOpenRef.current) setVerifying(false);
    }
  }, [finishPaid]);

  // Light background polling so the order completes without a manual click.
  // Demo mode waits for the user to click "I Have Completed Payment".
  useEffect(() => {
    if (!isOpen || phase !== "pending" || !intent?.reference || intent?.demo_mode) return;
    const timer = setInterval(() => {
      verifyPayment(false);
    }, VERIFY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isOpen, phase, intent?.reference, intent?.demo_mode, verifyPayment]);

  const handleClose = useCallback(() => {
    if (
      verifyingRef.current ||
      completedRef.current ||
      phaseRef.current === "paid"
    ) {
      return;
    }

    const current = intentRef.current;
    const currentPhase = phaseRef.current;
    createSeqRef.current += 1;

    if (
      current?.reference &&
      (currentPhase === "pending" || currentPhase === "expired")
    ) {
      api.post(`/payments/khqr/${current.reference}/cancel/`).catch(() => {});
    }

    onCloseRef.current?.();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const isPaid = phase === "paid";
  const isPending = phase === "pending";
  const isExpired = phase === "expired";
  const canDismiss = !isPaid && !verifying;
  const merchantName = intent?.merchant_name || "EnStore";
  const displayAmount = formatAmount(
    intent?.amount ?? totalAmount,
    intent?.currency || "USD"
  );
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bakong-qr-title"
      onClick={() => {
        if (canDismiss) handleClose();
      }}
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm ${styles["bakong-modal-overlay"]}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-(--bg-surface) rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-(--border-subtle) text-(--text-primary) ${styles["bakong-modal-card"]}`}
      >
        {/* Bakong KHQR Header */}
        <div
          className={`bg-[#E1251B] text-white p-4 sm:p-5 flex items-center justify-between shadow-md ${styles["bakong-header"]}`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-black text-sm tracking-wider">
              KH
            </div>
            <div>
              <h3
                id="bakong-qr-title"
                className="font-extrabold text-base tracking-tight leading-tight flex items-center gap-1.5"
              >
                {t("bakong.headerTitle")}
              </h3>
              <p className="text-[11px] text-red-100 font-medium">
                {t("bakong.merchantName", { name: merchantName })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isPaid || verifying}
            aria-label={t("bakong.closeAria")}
            className="text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 text-center space-y-4 max-h-[85vh] overflow-y-auto">
          {isPaid ? (
            <div className="py-10 space-y-4">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-black text-(--text-primary)">
                {t("bakong.paidTitle")}
              </h4>
              <p className="text-xs text-(--text-muted)">
                {t("bakong.paidDesc")}
              </p>
            </div>
          ) : (
            <>
              {/* Amount Display */}
              <div className="bg-(--bg-surface-elevated) rounded-2xl p-3 border border-(--border-subtle) flex items-center justify-between px-4">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-(--text-muted) uppercase tracking-wider block">
                    {t("bakong.amountPayable")}
                  </span>
                  <span className="text-xl font-black text-(--text-primary)">
                    {displayAmount}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-(--text-muted) uppercase tracking-wider block">
                    {t("bakong.paymentMethodLabel")}
                  </span>
                  <span className="text-xs font-bold text-[#E1251B]">
                    {t("bakong.headerTitle")}
                  </span>
                </div>
              </div>

              {/* Dynamic QR Code */}
              <div className="relative inline-block overflow-hidden rounded-2xl border-2 border-slate-200 bg-white p-2 shadow-sm">
                {phase === "creating" && (
                  <div className="mx-auto flex h-[280px] w-[280px] max-w-full flex-col items-center justify-center gap-3 text-slate-500">
                    <RefreshCw className="h-8 w-8 animate-spin text-[#E1251B]" />
                    <p className="px-4 text-xs font-semibold">
                      {t("bakong.creating")}
                    </p>
                  </div>
                )}

                {phase === "pending" && intent?.qr && (
                  <div className="relative">
                    <QRCodeSVG
                      value={intent.qr}
                      size={280}
                      level="M"
                      marginSize={2}
                      title={t("bakong.headerTitle")}
                      className={`mx-auto block h-auto w-full max-w-[280px] transition-opacity ${
                        isExpired ? "opacity-20" : ""
                      }`}
                    />
                    {isExpired && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="rounded-full bg-red-100 px-4 py-1.5 text-xs font-bold text-red-700">
                          {t("bakong.expired")}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {phase === "expired" && (
                  <div className="mx-auto flex h-[280px] w-[280px] max-w-full flex-col items-center justify-center gap-3 text-slate-500">
                    <Clock className="h-8 w-8 text-red-500" />
                    <p className="px-4 text-sm font-bold text-red-600">
                      {t("bakong.expired")}
                    </p>
                  </div>
                )}

                {phase === "error" && (
                  <div className="mx-auto flex h-[280px] w-[280px] max-w-full flex-col items-center justify-center gap-3 px-6 text-slate-500">
                    <AlertCircle className="h-8 w-8 text-red-500" />
                    <p className="text-xs font-semibold text-red-600">
                      {error || t("bakong.createFailed")}
                    </p>
                  </div>
                )}

                {isPending && !isExpired && (
                  <div className="mt-2 flex items-center justify-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    <span>{t("bakong.validFor", { time: timeFormatted })}</span>
                  </div>
                )}
              </div>

              {isPending && (
                <div className="space-y-1 text-center">
                  {intent?.demo_mode ? (
                    <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-medium leading-relaxed text-amber-700 dark:text-amber-400">
                      {t("bakong.demoHint")}
                    </p>
                  ) : (
                    <p className="text-xs font-medium leading-relaxed text-(--text-muted)">
                      {t("bakong.scanHint")}
                    </p>
                  )}
                  {intent?.account_id && (
                    <p className="flex items-center justify-center gap-1 text-[11px] text-(--text-muted)">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      {t("bakong.accountLabel", { account: intent.account_id })}
                    </p>
                  )}
                  {!intent?.demo_mode && (
                    <p className="flex items-center justify-center gap-1 text-[11px] font-medium text-(--text-muted)">
                      <RefreshCw className="h-3 w-3 animate-spin" />
                      {t("bakong.autoChecking")}
                    </p>
                  )}
                </div>
              )}

              {notice && isPending && (
                <p
                  role="status"
                  className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-400"
                >
                  {notice}
                </p>
              )}

              {error && phase !== "error" && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600"
                >
                  {error}
                </p>
              )}

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                {isExpired && (
                  <button
                    type="button"
                    onClick={createPayment}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-(--accent-cta) py-3.5 text-sm font-extrabold text-(--accent-cta-text) shadow-md transition-all hover:bg-(--accent-cta-hover)"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {t("bakong.regenerate")}
                  </button>
                )}

                {phase === "error" && (
                  <button
                    type="button"
                    onClick={createPayment}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E1251B] py-3.5 text-sm font-extrabold text-white shadow-md transition-all hover:bg-[#c91e15]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {t("bakong.tryAgain")}
                  </button>
                )}

                {phase === "creating" && (
                  <button
                    type="button"
                    disabled
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E1251B] py-3.5 text-sm font-extrabold text-white opacity-75 shadow-md"
                  >
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    {t("bakong.creating")}
                  </button>
                )}

                {isPending && !isExpired && (
                  <button
                    type="button"
                    onClick={() => verifyPayment(true)}
                    disabled={verifying}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E1251B] py-3.5 text-sm font-extrabold text-white shadow-md transition-all hover:bg-[#c91e15] disabled:cursor-not-allowed disabled:opacity-75"
                  >
                    {verifying ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        {t("bakong.verifying")}
                      </>
                    ) : (
                      <>
                        <QrCode className="h-4 w-4" />
                        {t("bakong.confirmPaid")}
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isPaid || verifying}
                  className="w-full cursor-pointer py-2 text-xs font-semibold text-(--text-muted) transition-colors hover:text-(--text-primary) disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {t("bakong.cancelOther")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
