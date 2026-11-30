import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import BrandMark from "../BrandMark/BrandMark";
import styles from "./AuthShell.module.css";

const PERKS = [
  {
    icon: Truck,
    title: "Free delivery over $50",
    text: "Carefully packed and shipped in 1–3 days.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by design",
    text: "Your details are protected with JWT security.",
  },
  {
    icon: RotateCcw,
    title: "30-day easy returns",
    text: "Changed your mind? Send it back, no fuss.",
  },
];

export default function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}) {
  return (
    <div className="container-page py-8 sm:py-12">
      <div className={`grid overflow-hidden rounded-[2rem] border border-(--border-subtle) bg-(--bg-surface) shadow-(--shadow-card) lg:grid-cols-[0.92fr_1.08fr] ${styles["auth-shell-card"]}`}>
        {/* Brand panel */}
        <aside className={`relative hidden flex-col justify-between overflow-hidden bg-(--hero-ink) p-10 text-(--hero-text) lg:flex xl:p-12 ${styles["auth-brand-panel"]}`}>
          <div className="pointer-events-none absolute -left-24 -top-20 h-72 w-72 rounded-full bg-[#8a4b12]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-(--accent-highlight)/20 blur-3xl" />
          <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />

          <Link to="/" className="relative flex items-center gap-3">
            <BrandMark className="h-11 w-11 shrink-0" />
            <span className="font-heading text-[1.5rem] font-semibold tracking-[-0.03em]">
              En
              <span className="italic text-(--accent-highlight)">Store</span>
            </span>
          </Link>

          <div className="relative my-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.17em] backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-(--accent-highlight)" />
              Curated everyday goods
            </span>
            <h2 className="mt-5 max-w-sm text-[2.4rem] font-semibold leading-[1.08] tracking-[-0.03em]">
              A calmer way to shop the things you{" "}
              <span className="italic text-(--accent-highlight)">
                love.
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-(--hero-muted)">
              Save your basket, track every order, and check out in a few
              thoughtful clicks.
            </p>

            <ul className="mt-8 space-y-4">
              {PERKS.map((perk) => {
                const Icon = perk.icon;
                return (
                  <li key={perk.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-(--accent-highlight)">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-bold">{perk.title}</p>
                      <p className="mt-0.5 text-[11px] text-(--hero-muted)">
                        {perk.text}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="relative rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm">
            <div className="flex items-center gap-0.5">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className="h-3 w-3 fill-(--accent-highlight) text-(--accent-highlight)"
                />
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-(--hero-muted)">
              &ldquo;Every order arrives like a little gift. The details make
              all the difference.&rdquo;
            </p>
            <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em]">
              Amara · Phnom Penh
            </p>
          </div>
        </aside>

        {/* Form panel */}
        <section className="flex items-center justify-center p-6 sm:p-10 lg:p-14">
          <div className="w-full max-w-md">
            <Link
              to="/"
              className="mb-8 flex w-fit items-center gap-2.5 lg:hidden"
            >
              <BrandMark className="h-10 w-10 shrink-0" />
              <span className="font-heading text-[1.4rem] font-semibold tracking-[-0.03em] text-(--text-primary)">
                En
                <span className="italic text-(--accent-highlight)">Store</span>
              </span>
            </Link>

            <span className="eyebrow">{eyebrow}</span>
            <h1 className="mt-2 text-[2rem] font-semibold leading-tight tracking-[-0.03em] text-(--text-primary)">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-(--text-muted)">
                {subtitle}
              </p>
            )}

            <div className="mt-7">{children}</div>

            {footer && (
              <div className="mt-6 border-t border-(--border-subtle) pt-5">
                {footer}
              </div>
            )}

            <Link
              to="/products"
              className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-bold text-(--text-muted) transition-colors hover:text-(--accent-highlight)"
            >
              Continue browsing as a guest
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
