import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  Heart,
  Mail,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import styles from "./AboutUsPage.module.css";
const _pageRoot = styles.pageRoot;

const VALUES = [
  {
    icon: Store,
    title: "Curated, not crowded",
    text: "We choose a small number of pieces we genuinely love — quality over endless aisles.",
  },
  {
    icon: Truck,
    title: "Packed with care",
    text: "Every order is checked, wrapped and dispatched with the attention it deserves.",
  },
  {
    icon: ShieldCheck,
    title: "Trust in every click",
    text: "Secure accounts, protected checkout and honest stock information, always.",
  },
];

export default function AboutUsPage() {
  return (
    <div className="container-page py-10 transition-colors duration-200">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="transition-colors hover:text-(--accent-highlight)">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-(--text-secondary)">About us</span>
      </nav>

      {/* Intro */}
      <section className="relative mt-5 overflow-hidden rounded-[2rem] border border-white/10 bg-(--hero-ink) text-(--hero-text) shadow-(--shadow-card)">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#8a4b12]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-0 h-80 w-80 rounded-full bg-(--accent-highlight)/20 blur-3xl" />
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-80" />

        <div className="relative grid gap-10 px-6 py-10 sm:px-10 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:px-14 lg:py-16">
          <div className="reveal-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-(--accent-highlight)" />
              Our story
            </span>
            <h1 className="mt-5 max-w-xl text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
              A small store with a{" "}
              <span className="italic text-(--accent-highlight)">
                big heart.
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-(--hero-muted) sm:text-base">
              EnStore began with a simple idea: shopping online should feel
              considered, not chaotic. We bring together books, technology,
              fashion and home essentials that earn their place in your life.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/products" className="btn btn-accent group">
                Explore the collection
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/contact-us"
                className="btn border-white/20 bg-white/[0.04] text-(--hero-text) hover:border-white/35 hover:bg-white/[0.10]"
              >
                Say hello
              </Link>
            </div>
          </div>

          {/* Stats panel */}
          <div className="reveal-up reveal-delay-2 relative rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-6 backdrop-blur-sm sm:p-8">
            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-(--hero-muted)">
              <Heart className="h-3.5 w-3.5 text-(--accent-highlight)" />
              What we stand for
            </div>

            <div className="mt-6 divide-y divide-white/10">
              {[
                { value: "100%", label: "Carefully chosen pieces" },
                { value: "1–3 days", label: "Typical delivery window" },
                { value: "30 days", label: "No-fuss returns" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <span className="font-heading text-2xl font-semibold tracking-tight">
                    {stat.value}
                  </span>
                  <span className="max-w-[9rem] text-right text-[11px] leading-snug text-(--hero-muted)">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div>
          <span className="eyebrow">Why EnStore</span>
          <h2 className="mt-2 text-3xl font-semibold leading-tight tracking-[-0.03em] text-(--text-primary) sm:text-4xl">
            Fewer things, chosen better.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-(--text-muted)">
            We&apos;re a full-stack boutique built by people who care about the
            details — from the weight of a good book to the finish on a pair of
            headphones.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-(--text-muted)">
            Our catalogue is intentionally small. Each product is picked for how
            it looks, how it lasts and how it fits into a real everyday routine.
          </p>
          <Link to="/products" className="link-arrow mt-6">
            See what we&apos;ve chosen
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-3">
          {VALUES.map((value) => {
            const Icon = value.icon;
            return (
              <div
                key={value.title}
                className="group flex items-start gap-4 rounded-[1.35rem] border border-(--border-subtle) bg-(--bg-surface) p-5 shadow-(--shadow-card) transition-all duration-300 hover:-translate-y-0.5 hover:border-(--border-strong)"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-(--accent-soft) text-(--accent-highlight)">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-(--text-primary)">
                    {value.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-(--text-muted)">
                    {value.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="mt-14 rounded-[1.75rem] border border-(--border-subtle) bg-(--bg-surface) p-6 shadow-(--shadow-card) sm:p-8">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-(--accent-soft) text-(--accent-highlight)">
              <Mail className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-semibold text-(--text-primary)">
                Questions, ideas or just a hello?
              </h2>
              <p className="mt-1 text-sm text-(--text-muted)">
                We read every message and usually reply within one working day.
              </p>
            </div>
          </div>
          <Link to="/contact-us" className="btn btn-primary shrink-0">
            Contact us
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
