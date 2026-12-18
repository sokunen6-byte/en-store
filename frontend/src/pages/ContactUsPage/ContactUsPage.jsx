import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  RefreshCw,
  Send,
} from "lucide-react";
import api from "../../services/api";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./ContactUsPage.module.css";
const _pageRoot = styles.pageRoot;

export default function ContactUsPage() {
  const { t } = useTranslation();
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;

    const name = formData.name.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();
    if (!name || !email || !message) {
      setError(t("contact.validationError"));
      return;
    }

    setSending(true);
    setError(null);
    try {
      await api.post("/contact/", { name, email, message });
      setFormData((prev) => ({ ...prev, name, email, message }));
      setSubmitted(true);
    } catch (err) {
      const status = err.response?.status;
      if (status === 429) {
        setError(t("contact.rateLimited"));
      } else if (status === 400) {
        setError(t("contact.validationError"));
      } else {
        setError(t("contact.sendFailed"));
      }
    } finally {
      setSending(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: "", email: "", message: "" });
    setError(null);
    setSubmitted(false);
  };

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  return (
    <div className="container-page py-10 transition-colors duration-200">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="transition-colors hover:text-(--accent-highlight)">
          {t("common.home")}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-(--text-secondary)">{t("nav.contact")}</span>
      </nav>

      <div className="mt-5 max-w-2xl">
        <span className="eyebrow">{t("contact.eyebrow")}</span>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em] text-(--text-primary) sm:text-5xl">
          {t("contact.title")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-(--text-muted)">
          {t("contact.subtitle")}
        </p>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        {/* Contact details */}
        <aside className="space-y-3.5">
          <div className="rounded-[1.5rem] border border-white/10 bg-(--hero-ink) p-6 text-(--hero-text) shadow-(--shadow-card) sm:p-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em]">
              <MessageSquare className="h-3 w-3 text-(--accent-highlight)" />
              {t("contact.careBadge")}
            </span>
            <h2 className="mt-4 text-2xl font-semibold leading-tight">
              {t("contact.careTitle")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-(--hero-muted)">
              {t("contact.careDesc")}
            </p>

            <ul className="mt-6 space-y-4 border-t border-white/10 pt-5 text-sm">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-(--hero-muted)">
                    {t("contact.emailLabel")}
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
                    {t("contact.studioLabel")}
                  </p>
                  <p className="mt-0.5 font-semibold">{t("footer.location")}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-(--accent-highlight)" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-(--hero-muted)">
                    {t("contact.hoursLabel")}
                  </p>
                  <p className="mt-0.5 font-semibold">{t("footer.hours")}</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="rounded-[1.35rem] border border-(--border-subtle) bg-(--bg-surface) p-5 shadow-(--shadow-card)">
            <p className="text-[11px] leading-relaxed text-(--text-muted)">
              {t("contact.policyNote")}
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
                {t("contact.sentTitle")}
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-(--text-muted)">
                {t("contact.sentDesc", {
                  name: formData.name.split(" ")[0] || formData.name,
                  email: formData.email,
                })}
              </p>
              <button
                type="button"
                onClick={resetForm}
                className="btn btn-primary btn-sm mt-6"
              >
                <Send className="h-4 w-4" />
                {t("contact.sendAnother")}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-(--text-primary)">
                  {t("contact.formTitle")}
                </h2>
                <p className="mt-1 text-xs text-(--text-muted)">
                  {t("contact.formSub")}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="field-label">
                    {t("contact.nameLabel")}
                  </label>
                  <input
                    id="contact-name"
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder={t("contact.namePh")}
                    className="input-field h-12"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="field-label">
                    {t("contact.emailFieldLabel")}
                  </label>
                  <input
                    id="contact-email"
                    required
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="you@example.com"
                    className="input-field h-12"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="field-label">
                  {t("contact.messageLabel")}
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={7}
                  value={formData.message}
                  onChange={(e) => updateField("message", e.target.value)}
                  placeholder={t("contact.messagePh")}
                  className="input-field resize-none"
                  maxLength={5000}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 p-3.5 text-xs font-medium text-red-600"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={sending}
                className="btn btn-primary btn-block h-12 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {sending ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    {t("contact.sending")}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {t("contact.sendBtn")}
                  </>
                )}
              </button>

              <p className="text-center text-[10.5px] text-(--text-muted)">
                {t("contact.replyNote")}
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
