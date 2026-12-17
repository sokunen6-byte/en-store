import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Send,
} from "lucide-react";
import styles from "./ContactUsPage.module.css";
const _pageRoot = styles.pageRoot;

export default function ContactUsPage() {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const resetForm = () => {
    setFormData({ name: "", email: "", message: "" });
    setSubmitted(false);
  };

  return (
    <div className="container-page py-10 transition-colors duration-200">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="transition-colors hover:text-(--accent-highlight)">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-(--text-secondary)">Contact</span>
      </nav>

      <div className="mt-5 max-w-2xl">
        <span className="eyebrow">We&apos;re listening</span>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em] text-(--text-primary) sm:text-5xl">
          Get in touch
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-(--text-muted)">
          A question about an order, a product idea, or just want to say hello?
          Send us a note — we read every message.
        </p>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        {/* Contact details */}
        <aside className="space-y-3.5">
          <div className="rounded-[1.5rem] border border-white/10 bg-(--hero-ink) p-6 text-(--hero-text) shadow-(--shadow-card) sm:p-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em]">
              <MessageSquare className="h-3 w-3 text-(--accent-highlight)" />
              Customer care
            </span>
            <h2 className="mt-4 text-2xl font-semibold leading-tight">
              A real person will get back to you.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-(--hero-muted)">
              No bots, no endless forms — just a friendly reply from our small
              team.
            </p>

            <ul className="mt-6 space-y-4 border-t border-white/10 pt-5 text-sm">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-(--hero-muted)">
                    Email
                  </p>
                  <a
                    href="mailto:sokunen118@outlook.com"
                    className="mt-0.5 block font-semibold transition-colors hover:text-(--accent-highlight)"
                  >
                    sokunen118@outlook.com
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-(--hero-muted)">
                    Studio
                  </p>
                  <p className="mt-0.5 font-semibold">Siem Reap, Cambodia</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-(--hero-muted)">
                    Hours
                  </p>
                  <p className="mt-0.5 font-semibold">Mon – Sat · 8:00 – 22:00</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="rounded-[1.35rem] border border-(--border-subtle) bg-(--bg-surface) p-5 shadow-(--shadow-card)">
            <p className="text-[11px] leading-relaxed text-(--text-muted)">
              Looking for a quick answer about delivery or returns? Most common
              questions are covered in our store policies at checkout.
            </p>
          </div>
        </aside>

        {/* Form */}
        <div className="rounded-[1.5rem] border border-(--border-subtle) bg-(--bg-surface) p-6 shadow-(--shadow-card) sm:p-8">
          {submitted ? (
            <div className="reveal-fade flex min-h-[26rem] flex-col items-center justify-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-(--success-soft) text-(--success)">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h2 className="mt-5 text-2xl font-semibold text-(--text-primary)">
                Draft ready to send
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-(--text-muted)">
                Thanks,{" "}
                <span className="font-bold text-(--text-secondary)">
                  {formData.name.split(" ")[0] || "friend"}
                </span>
                . Direct form submission isn&apos;t connected to a mail server
                yet — click below to open your email app with your message
                prefilled for{" "}
                <span className="font-bold text-(--text-secondary)">
                  sokunen118@outlook.com
                </span>
                .
              </p>
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={`mailto:sokunen118@outlook.com?subject=${encodeURIComponent(
                    `EnStore inquiry from ${formData.name}`
                  )}&body=${encodeURIComponent(
                    `${formData.message}\n\n— ${formData.name} (${formData.email})`
                  )}`}
                  className="btn btn-primary btn-sm"
                >
                  <Mail className="h-4 w-4" />
                  Open in email app
                </a>
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn btn-outline btn-sm"
                >
                  Edit message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-(--text-primary)">
                  Send a message
                </h2>
                <p className="mt-1 text-xs text-(--text-muted)">
                  Fill in the form below and we&apos;ll be in touch.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="field-label">
                    Your name
                  </label>
                  <input
                    id="contact-name"
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g. John Doe"
                    className="input-field h-12"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="field-label">
                    Email address
                  </label>
                  <input
                    id="contact-email"
                    required
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="you@example.com"
                    className="input-field h-12"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="field-label">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={7}
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  placeholder="Tell us how we can help…"
                  className="input-field resize-none"
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block h-12">
                <Send className="h-4 w-4" />
                Send message
              </button>

              <p className="text-center text-[10.5px] text-(--text-muted)">
                We normally reply within one working day.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
