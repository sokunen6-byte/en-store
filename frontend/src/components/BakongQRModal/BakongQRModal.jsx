import React, { useState, useEffect, useRef, useCallback } from "react";
import { X, QrCode, CheckCircle2, Clock, RefreshCw, ShieldCheck } from "lucide-react";
import abaQrImage from "../../assets/aba-khqr.jpg";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./BakongQRModal.module.css";

export default function BakongQRModal({ isOpen, onClose, onConfirmPayment, totalAmount }) {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState(300);
  const [processing, setProcessing] = useState(false);
  const [paid, setPaid] = useState(false);

  const verifyTimerRef = useRef(null);
  const confirmTimerRef = useRef(null);

  const clearPaymentTimers = useCallback(() => {
    if (verifyTimerRef.current) {
      clearTimeout(verifyTimerRef.current);
      verifyTimerRef.current = null;
    }
    if (confirmTimerRef.current) {
      clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    clearPaymentTimers();
    setTimeLeft(300);
    setPaid(false);
    setProcessing(false);
    onClose();
  }, [clearPaymentTimers, onClose]);

  const khrAmount = Math.round(totalAmount * 4100);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !processing && !paid) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, processing, paid, handleClose]);

  useEffect(() => {
    return () => clearPaymentTimers();
  }, [clearPaymentTimers]);

  if (!isOpen) return null;

  const isExpired = timeLeft <= 0;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const handleSimulatePayment = () => {
    if (processing || paid || isExpired) return;
    clearPaymentTimers();
    setProcessing(true);
    verifyTimerRef.current = setTimeout(() => {
      verifyTimerRef.current = null;
      setProcessing(false);
      setPaid(true);
      confirmTimerRef.current = setTimeout(() => {
        confirmTimerRef.current = null;
        onConfirmPayment();
      }, 1200);
    }, 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bakong-qr-title"
      onClick={() => {
        if (!processing && !paid) handleClose();
      }}
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm ${styles["bakong-modal-overlay"]}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-(--bg-surface) rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-(--border-subtle) text-(--text-primary) ${styles["bakong-modal-card"]}`}
      >
        {/* ABA / Bakong Header */}
        <div className={`bg-[#E1251B] text-white p-4 sm:p-5 flex items-center justify-between shadow-md ${styles["bakong-header"]}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-black text-sm tracking-wider">
              KH
            </div>
            <div>
              <h3 id="bakong-qr-title" className="font-extrabold text-base tracking-tight leading-tight flex items-center gap-1.5">
                {t("bakong.headerTitle")}
              </h3>
              <p className="text-[11px] text-red-100 font-medium">
                {t("bakong.merchant")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close payment modal"
            className="text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 text-center space-y-4 max-h-[85vh] overflow-y-auto">
          {paid ? (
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
              {/* Amounts Display */}
              <div className="bg-(--bg-surface-elevated) rounded-2xl p-3 border border-(--border-subtle) flex items-center justify-between px-4">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-(--text-muted) uppercase tracking-wider block">
                    {t("bakong.amountPayable")}
                  </span>
                  <span className="text-xl font-black text-(--text-primary)">
                    ${totalAmount.toFixed(2)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-(--text-muted) uppercase tracking-wider block">
                    {t("bakong.khrEquivalent")}
                  </span>
                  <span className="text-xs font-bold text-[#E1251B]">
                    ៛ {khrAmount.toLocaleString()} KHR
                  </span>
                </div>
              </div>

              {/* Official QR Code Stand Image */}
              <div className="relative inline-block overflow-hidden rounded-2xl border-2 border-slate-200 bg-white p-2 shadow-sm">
                <img
                  src={abaQrImage}
                  alt="ABA QR KHQR - EN SOKUN (006 347 202)"
                  className={`mx-auto h-auto max-h-[380px] w-full max-w-[290px] rounded-xl object-contain transition-opacity ${isExpired ? "opacity-30" : ""}`}
                />

                {/* Expiry Timer */}
                <div className={`mt-2 flex items-center justify-center gap-1.5 text-xs font-bold py-1 px-3 rounded-full ${isExpired ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-700"}`}>
                  <Clock className={`w-3.5 h-3.5 ${isExpired ? "text-red-600" : "text-amber-600"}`} />
                  <span>{isExpired ? t("bakong.expired") : t("bakong.validFor", { time: timeFormatted })}</span>
                </div>
              </div>

              <div className="space-y-1 text-center">
                <p className="text-xs font-medium text-(--text-muted) leading-relaxed">
                  {t("bakong.scanHint")}
                </p>
                <p className="text-[11px] text-(--text-muted) flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  {t("bakong.officialAccount")}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                {isExpired ? (
                  <button
                    type="button"
                    onClick={() => setTimeLeft(300)}
                    className="w-full py-3.5 bg-(--accent-cta) hover:bg-(--accent-cta-hover) text-(--accent-cta-text) font-extrabold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {t("bakong.regenerate")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSimulatePayment}
                    disabled={processing}
                    className="w-full py-3.5 bg-[#E1251B] hover:bg-[#c91e15] text-white font-extrabold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                  >
                    {processing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        {t("bakong.verifying")}
                      </>
                    ) : (
                      <>
                        <QrCode className="w-4 h-4" />
                        {t("bakong.confirmPaid")}
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2 text-xs font-semibold text-(--text-muted) hover:text-(--text-primary) transition-colors cursor-pointer"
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
