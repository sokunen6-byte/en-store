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
import styles from "./Footer.module.css";

const SHOP_LINKS = [
  { to: "/products", label: "All products" },
  { to: "/cart", label: "Shopping cart" },
  { to: "/payment", label: "Payment" },
  { to: "/orders", label: "My orders" },
];

const COMPANY_LINKS = [
  { to: "/", label: "Home" },
  { to: "/about-us", label: "About us" },
  { to: "/contact-us", label: "Contact" },
];

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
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
                The EnStore edit
              </span>
              <h2 className="mt-3 text-2xl font-semibold leading-tight sm:text-3xl">
                Bring something lovely home.
              </h2>
              <p className="mt-2 text-sm text-(--hero-muted)">
                Thoughtfully chosen books, technology and daily essentials —
                delivered to your door.
              </p>
            </div>

            <Link
              to="/products"
              className="btn btn-inverse group shrink-0"
            >
              Start browsing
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
              A calm, curated corner of the internet for books, tech, fashion
              and the little things that make a day better.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-[11px] font-semibold text-(--text-muted)">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-(--accent-highlight)" />
                Fast delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-(--accent-highlight)" />
                Secure checkout
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-(--text-primary)">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5">
              {SHOP_LINKS.map((link) => (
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
              Company
            </h3>
            <ul className="mt-4 space-y-2.5">
              {COMPANY_LINKS.map((link) => (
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
                  Sign in
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-(--text-primary)">
              Need a hand?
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
                Siem Reap, Cambodia
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                Mon – Sat, 8:00 – 22:00
              </li>
            </ul>
          </div>
        </div>

        {/* ── Bottom bar ───────────────────────────────── */}
        <div className={styles["footer-bottom-bar"]}>
          <p className="text-[11px] text-(--text-muted)">
            &copy; {CURRENT_YEAR} EnStore. All rights reserved.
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
            Built with React &amp; Django
          </p>
        </div>
      </div>
    </footer>
  );
}
