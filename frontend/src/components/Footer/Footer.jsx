import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import BrandMark from "../BrandMark/BrandMark";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./Footer.module.css";

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  const { t } = useTranslation();

  const shopLinks = [
    { to: "/products", label: t("footer.allProducts") },
    { to: "/cart", label: t("footer.shoppingCart") },
    { to: "/payment", label: t("footer.payment") },
    { to: "/orders", label: t("footer.myOrders") },
  ];

  const companyLinks = [
    { to: "/", label: t("footer.home") },
    { to: "/about-us", label: t("footer.aboutUs") },
    { to: "/contact-us", label: t("footer.contact") },
  ];
  return (
    <footer className={styles["footer-root"]}>
      {/* ── Closing call to action ─────────────────────── */}
      <div className="container-page pt-12">
        <div className={styles["footer-cta-card"]}>
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-(--accent-highlight)/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-[#8a4b12]/30 blur-3xl" />
          <div className="hero-grid pointer-events-none absolute inset-0 opacity-60" />

          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <span className="eyebrow text-(--accent-highlight)">
                <Sparkles className="h-3.5 w-3.5" />
                {t("footer.ctaEyebrow")}
              </span>
              <h2 className="mt-3 text-2xl font-semibold leading-tight sm:text-3xl">
                {t("footer.ctaTitle")}
              </h2>
              <p className="mt-2 text-sm text-(--hero-muted)">
                {t("footer.ctaDesc")}
              </p>
            </div>

            <Link
              to="/products"
              className="btn btn-inverse group shrink-0"
            >
              {t("footer.ctaButton")}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* ── Link columns ───────────────────────────────── */}
      <div className="container-page">
        <div className={styles["footer-nav-grid"]}>
          <div>
            <Link to="/" className="flex items-center gap-3">
              <BrandMark className="h-11 w-11 shrink-0" />
              <span className="font-heading text-[1.5rem] font-semibold tracking-[-0.03em] text-(--text-primary)">
                En<span className="italic text-(--accent-highlight)">Store</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-(--text-muted)">
              {t("footer.brandDesc")}
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-[11px] font-semibold text-(--text-muted)">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-(--accent-highlight)" />
                {t("footer.fastDelivery")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-(--accent-highlight)" />
                {t("footer.secureCheckout")}
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-(--text-primary)">
              {t("footer.shopTitle")}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {shopLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-(--text-muted) transition-colors hover:text-(--accent-highlight)"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-(--text-primary)">
              {t("footer.companyTitle")}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {companyLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-(--text-muted) transition-colors hover:text-(--accent-highlight)"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/login"
                  className="text-sm text-(--text-muted) transition-colors hover:text-(--accent-highlight)"
                >
                  {t("footer.signIn")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-(--text-primary)">
              {t("footer.helpTitle")}
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-(--text-muted)">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                <a
                  href="mailto:sokunen118@outlook.com"
                  className="transition-colors hover:text-(--accent-highlight)"
                >
                  sokunen118@outlook.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                {t("footer.location")}
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                {t("footer.hours")}
              </li>
            </ul>
          </div>
        </div>

        {/* ── Bottom bar ───────────────────────────────── */}
        <div className={styles["footer-bottom-bar"]}>
          <p className="text-[11px] text-(--text-muted)">
            {t("footer.rights", { year: CURRENT_YEAR })}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {["VISA", "Mastercard", "KHQR", "COD"].map((method) => (
              <span
                key={method}
                className="rounded-md border border-(--border-subtle) bg-(--bg-surface-elevated) px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-(--text-muted)"
              >
                {method}
              </span>
            ))}
          </div>

          <p className="text-[11px] text-(--text-muted)">
            {t("footer.builtWith")}
          </p>
        </div>
      </div>
    </footer>
  );
}
