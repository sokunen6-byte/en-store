import React from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./OrderSuccessPage.module.css";
const _pageRoot = styles.pageRoot;

export default function OrderSuccessPage() {
  const { t } = useTranslation();
  const { id } = useParams();

  const nextSteps = [
    { icon: CheckCircle2, title: t("orderSuccess.step1Title"), text: t("orderSuccess.step1Text") },
    { icon: Package, title: t("orderSuccess.step2Title"), text: t("orderSuccess.step2Text") },
    { icon: Truck, title: t("orderSuccess.step3Title"), text: t("orderSuccess.step3Text") },
  ];

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="reveal-up flex flex-col items-center text-center">
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-(--success-soft) text-(--success)">
            <span className="absolute inset-0 animate-ping rounded-full bg-(--success-soft) opacity-40 [animation-duration:2.5s]" />
            <CheckCircle2 className="relative h-10 w-10" />
          </span>

          <span className="eyebrow mt-6 text-(--success)">
            <Check className="h-3.5 w-3.5" />
            {t("orderSuccess.badge")}
          </span>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em] text-(--text-primary) sm:text-5xl">
            {t("orderSuccess.title")}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-(--text-muted)">
            {t("orderSuccess.subtitle", { id })}
          </p>
        </div>

        {/* Summary */}
        <div className="mt-9 overflow-hidden rounded-[1.5rem] border border-(--border-subtle) bg-(--bg-surface) shadow-(--shadow-card)">
          <div className="grid grid-cols-1 divide-y divide-(--border-subtle) sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              { label: t("orderSuccess.orderNumber"), value: `#${id}`, accent: false },
              { label: t("orderSuccess.status"), value: t("orderSuccess.processing"), accent: true },
              { label: t("orderSuccess.payment"), value: t("orderSuccess.confirmed"), accent: false },
            ].map((row) => (
              <div key={row.label} className="px-5 py-4 text-center">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-(--text-muted)">
                  {row.label}
                </p>
                <p
                  className={`mt-1.5 text-sm font-extrabold ${
                    row.accent
                      ? "text-(--accent-highlight)"
                      : "text-(--text-primary)"
                  }`}
                >
                  {row.value}
                </p>
              </div>
            ))}
          </div>

          <div className="border-t border-(--border-subtle) bg-(--bg-surface-muted) px-5 py-6 sm:px-7">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-(--text-muted)">
              {t("orderSuccess.nextTitle")}
            </h2>
            <div className="mt-4 space-y-4">
              {nextSteps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="flex items-start gap-3.5">
                    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-(--border-subtle) bg-(--bg-surface) text-(--accent-highlight)">
                      <Icon className="h-4 w-4" />
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-(--accent-highlight) text-[8px] font-extrabold text-(--accent-contrast)">
                        {index + 1}
                      </span>
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-(--text-primary)">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-(--text-muted)">
                        {step.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/orders" className="btn btn-outline">
            <Package className="h-4 w-4" />
            {t("orderSuccess.viewAll")}
          </Link>
          <Link to="/products" className="btn btn-primary group">
            {t("orderSuccess.continue")}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-[10.5px] text-(--text-muted)">
          <ShieldCheck className="h-3.5 w-3.5 text-(--success)" />
          {t("cart.safeCheckout")}
        </p>
      </div>
    </div>
  );
}
