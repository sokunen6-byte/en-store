import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import { useTranslation } from "../../hooks/useTranslation";
import AuthShell from "../AuthShell/AuthShell";
import styles from "./Register.module.css";

export default function Register() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const { register, loading, error, isAuthenticated, clearError } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const rawRedirect = new URLSearchParams(location.search).get("redirect") || "/";
  const redirect = /^\/(?!\/)/.test(rawRedirect) ? rawRedirect : "/";

  useEffect(() => {
    clearError();
    return () => clearError();
  }, [clearError]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirect, { replace: true });
    }
  }, [isAuthenticated, navigate, redirect]);

  const updateField = (field, value) =>
    setFormData({ ...formData, [field]: value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await register(formData);
    if (res.success) {
      toast.success("Account created", "Welcome to EnStore!");
      navigate(redirect);
    } else {
      toast.error(
        "Registration failed",
        res.error || "Please check your information."
      );
    }
  };

  return (
    <AuthShell
      eyebrow={t("auth.joinEyebrow")}
      title={t("auth.registerTitle")}
      subtitle={t("auth.registerSub")}
      footer={
        <p className={styles["register-footer-text"]}>
          {t("auth.alreadyHave")}{" "}
          <Link
            to={`/login${location.search}`}
            className={styles["register-footer-link"]}
          >
            {t("auth.signIn")}
          </Link>
        </p>
      }
    >
      {redirect && redirect !== "/" && (
        <div className={styles["register-redirect-banner"]}>
          <ShieldCheck className={styles["register-redirect-icon"]} />
          <span>
            {t("auth.redirectRegister")}{" "}
            <Link
              to={`/login${location.search}`}
              className={styles["register-redirect-link"]}
            >
              {t("auth.signIn")}
            </Link>
          </span>
        </div>
      )}

      {error && (
        <div role="alert" className={styles["register-error-banner"]}>
          <AlertCircle className={styles["register-error-icon"]} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles["register-form"]}>
        <div className={styles["register-row"]}>
          <div className={styles["register-field"]}>
            <label htmlFor="register-first-name" className="field-label">
              {t("auth.firstName")}
            </label>
            <div className={styles["register-input-group"]}>
              <User className={styles["register-input-icon"]} />
              <input
                id="register-first-name"
                required
                type="text"
                value={formData.first_name}
                onChange={(e) => updateField("first_name", e.target.value)}
                placeholder="John"
                autoComplete="given-name"
                className="input-field h-12 pl-9"
              />
            </div>
          </div>

          <div className={styles["register-field"]}>
            <label htmlFor="register-last-name" className="field-label">
              {t("auth.lastName")}
            </label>
            <input
              id="register-last-name"
              type="text"
              value={formData.last_name}
              onChange={(e) => updateField("last_name", e.target.value)}
              placeholder="Doe"
              autoComplete="family-name"
              className="input-field h-12"
            />
          </div>
        </div>

        <div className={styles["register-field"]}>
          <label htmlFor="register-email" className="field-label">
            {t("auth.email")}
          </label>
          <div className={styles["register-input-group"]}>
            <Mail className={styles["register-input-icon"]} />
            <input
              id="register-email"
              required
              type="email"
              value={formData.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="input-field h-12 pl-10"
            />
          </div>
        </div>

        <div className={styles["register-field"]}>
          <label htmlFor="register-password" className="field-label">
            {t("auth.password")}
          </label>
          <div className={styles["register-input-group"]}>
            <Lock className={styles["register-input-icon"]} />
            <input
              id="register-password"
              required
              minLength={8}
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={(e) => updateField("password", e.target.value)}
              placeholder={t("auth.passwordMin")}
              autoComplete="new-password"
              className="input-field h-12 pl-10 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className={styles["register-toggle-pw"]}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary btn-block h-12"
        >
          {loading ? t("auth.creatingAccount") : t("auth.createAccount")}
        </button>
      </form>
    </AuthShell>
  );
}
