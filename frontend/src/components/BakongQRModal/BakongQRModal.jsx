import React, { useState, useEffect } from "react";
import { X, QrCode, CheckCircle2, Clock, RefreshCw, ShieldCheck } from "lucide-react";
import abaQrImage from "../../assets/aba-khqr.jpg";
import styles from "./BakongQRModal.module.css";

export default function BakongQRModal({ isOpen, onClose, onConfirmPayment, totalAmount }) {
  const [timeLeft, setTimeLeft] = useState(300);
  const [processing, setProcessing] = useState(false);
  const [paid, setPaid] = useState(false);

  const khrAmount = Math.round(totalAmount * 4100);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  const handleClose = () => {
    setTimeLeft(300);
    setPaid(false);
    setProcessing(false);
    onClose();
  };

  if (!isOpen) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const handleSimulatePayment = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setPaid(true);
      setTimeout(() => {
        onConfirmPayment();
      }, 1200);
    }, 1800);
  };

  return (
    <div className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 ${styles["bakong-modal-overlay"]}`}>
      <div className={`bg-(--bg-surface) rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-(--border-subtle) animate-in zoom-in-95 duration-200 text-(--text-primary) ${styles["bakong-modal-card"]}`}>
        {/* ABA / Bakong Header */}
        <div className={`bg-[#E1251B] text-white p-4 sm:p-5 flex items-center justify-between shadow-md ${styles["bakong-header"]}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-black text-sm tracking-wider">
              KH
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-tight leading-tight flex items-center gap-1.5">
                ABA&apos; QR · KHQR
              </h3>
              <p className="text-[11px] text-red-100 font-medium">
                Merchant: EN SOKUN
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
            <div className="py-10 space-y-4 animate-in zoom-in-90 duration-300">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-black text-(--text-primary)">
                Payment Received!
              </h4>
              <p className="text-xs text-(--text-muted)">
                Verified with ABA Bank. Finalizing order...
              </p>
            </div>
          ) : (
            <>
              {/* Amounts Display */}
              <div className="bg-(--bg-surface-elevated) rounded-2xl p-3 border border-(--border-subtle) flex items-center justify-between px-4">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-(--text-muted) uppercase tracking-wider block">
                    Amount Payable
                  </span>
                  <span className="text-xl font-black text-(--text-primary)">
                    ${totalAmount.toFixed(2)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-(--text-muted) uppercase tracking-wider block">
                    KHR Equivalent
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
                  className="mx-auto h-auto max-h-[380px] w-full max-w-[290px] rounded-xl object-contain"
                />

                {/* Expiry Timer */}
                <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 py-1 px-3 rounded-full">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Valid for: {timeFormatted}</span>
                </div>
              </div>

              <div className="space-y-1 text-center">
                <p className="text-xs font-medium text-(--text-muted) leading-relaxed">
                  Scan with <strong className="text-(--text-primary)">ABA Mobile</strong> or any Bakong banking app.
                </p>
                <p className="text-[11px] text-(--text-muted) flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Official ABA Bank Account: 006 347 202 (USD)
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleSimulatePayment}
                  disabled={processing}
                  className="w-full py-3.5 bg-[#E1251B] hover:bg-[#c91e15] text-white font-extrabold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {processing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Verifying Payment...
                    </>
                  ) : (
                    <>
                      <QrCode className="w-4 h-4" />
                      I Have Completed Payment
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 text-xs font-semibold text-(--text-muted) hover:text-(--text-primary) transition-colors cursor-pointer"
                >
                  Cancel / Choose another payment
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
