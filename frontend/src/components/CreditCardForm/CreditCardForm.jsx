import React from "react";
import { CreditCard, Lock, ShieldCheck } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./CreditCardForm.module.css";

export default function CreditCardForm({ cardData, onChange }) {
  const { t } = useTranslation();
  const formatCardNumber = (val) => {
    const raw = val.replace(/\D/g, "").slice(0, 16);
    return raw.replace(/(\d{4})/g, "$1 ").trim();
  };

  const formatExpiry = (val) => {
    const raw = val.replace(/\D/g, "").slice(0, 4);
    if (raw.length >= 3) {
      return `${raw.slice(0, 2)}/${raw.slice(2, 4)}`;
    }
    return raw;
  };

  return (
    <div className="space-y-6 pt-2">
      {/* ── Visual Card Preview ───────────────────────── */}
      <div className={`relative w-full max-w-sm mx-auto aspect-[1.586] rounded-2xl p-6 text-white shadow-xl bg-gradient-to-tr from-slate-900 via-slate-800 to-indigo-900 border border-slate-700/50 flex flex-col justify-between overflow-hidden ${styles["credit-card-preview"]}`}>
        {/* Ambient background blur circles */}
        <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-indigo-500/20 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-36 h-36 rounded-full bg-amber-500/20 blur-2xl pointer-events-none" />

        {/* Card Header: Chip and Brand */}
        <div className="flex items-center justify-between z-10">
          <div className="w-11 h-8 rounded-md bg-amber-400/90 border border-amber-300 flex items-center justify-center p-1 shadow-inner">
            <div className="w-full h-full border border-amber-600/40 rounded-sm" />
          </div>
          <span className="text-xs font-black tracking-widest text-slate-300 uppercase">
            EnStore Pay
          </span>
        </div>

        {/* Card Number */}
        <div className="z-10 tracking-widest text-lg sm:text-xl font-mono font-bold text-slate-100">
          {cardData.number || "•••• •••• •••• ••••"}
        </div>

        {/* Card Footer: Name & Expiry */}
        <div className="flex items-end justify-between z-10 text-xs">
          <div>
            <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
              {t("card.cardholder")}
            </div>
            <div className="font-bold tracking-wide uppercase text-slate-200">
              {cardData.name || t("card.yourName")}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
              {t("card.expires")}
            </div>
            <div className="font-mono font-bold text-slate-200">
              {cardData.expiry || "MM/YY"}
            </div>
          </div>
        </div>
      </div>

      {/* ── Form Inputs ───────────────────────────────── */}
      <div className="space-y-4">
        <div>
          <label className="field-label" htmlFor="card-number-input">
            {t("card.cardNumber")}
          </label>
          <div className="relative">
            <CreditCard className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-muted)" />
            <input
              id="card-number-input"
              type="text"
              inputMode="numeric"
              autoComplete="cc-number"
              required
              maxLength={19}
              placeholder="1234 5678 9012 3456"
              value={cardData.number}
              onChange={(e) => onChange("number", formatCardNumber(e.target.value))}
              className="input-field h-12 pl-10 font-mono text-sm tracking-wider"
            />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="card-name-input">
            {t("card.cardholderName")}
          </label>
          <input
            id="card-name-input"
            type="text"
            autoComplete="cc-name"
            required
            placeholder="JOHN DOE"
            value={cardData.name}
            onChange={(e) => onChange("name", e.target.value.toUpperCase())}
            className="input-field h-12 tracking-wide uppercase text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="field-label" htmlFor="card-expiry-input">
              {t("card.expiryDate")}
            </label>
            <input
              id="card-expiry-input"
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              required
              maxLength={5}
              placeholder="MM/YY"
              value={cardData.expiry}
              onChange={(e) => onChange("expiry", formatExpiry(e.target.value))}
              className="input-field h-12 font-mono text-center text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="field-label" htmlFor="card-cvv-input">
                {t("card.cvv")}
              </label>
              <span className="text-[10px] text-(--text-muted) mb-1 font-semibold flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> {t("card.threeDigits")}
              </span>
            </div>
            <input
              id="card-cvv-input"
              type="password"
              inputMode="numeric"
              autoComplete="cc-csc"
              required
              maxLength={4}
              placeholder="•••"
              value={cardData.cvv}
              onChange={(e) => onChange("cvv", e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="input-field h-12 font-mono text-center text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-(--text-muted) pt-1 bg-(--bg-surface-elevated) p-3 rounded-xl border border-(--border-subtle)">
        <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
        <span>{t("card.encryptedNote")}</span>
      </div>
    </div>
  );
}
