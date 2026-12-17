import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { AlertCircle, Check, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import AuthShell from "../AuthShell/AuthShell";
import styles from "./Login.module.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const { login, loading, error, isAuthenticated, clearError } = useAuthStore();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await login(email, password, rememberMe);
    if (res.success) {
      toast.success("Welcome back!", "You're signed in successfully.");
      navigate(redirect);
    } else {
      toast.error(
        "Login failed",
        res.error || "Please verify your email and password."
      );
    }
  };

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to your account"
      subtitle="Pick up where you left off — your cart, orders and saved details are waiting."
      footer={
        <p className={styles["login-footer-text"]}>
          New to EnStore?{" "}
          <Link
            to={`/register${location.search}`}
            className={styles["login-footer-link"]}
          >
            Create an account
          </Link>
        </p>
      }
    >
      {redirect && redirect !== "/" && (
        <div className={styles["login-redirect-banner"]}>
          <ShieldCheck className={styles["login-redirect-icon"]} />
          <span>
            Sign in to continue with your order. Don&apos;t have an account yet?{" "}
            <Link
              to={`/register${location.search}`}
              className={styles["login-redirect-link"]}
            >
              Create account
            </Link>
          </span>
        </div>
      )}

      {error && (
        <div role="alert" className={styles["login-error-banner"]}>
          <AlertCircle className={styles["login-error-icon"]} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles["login-form"]}>
        <div className={styles["login-field"]}>
          <label htmlFor="login-email" className="field-label">
            Email address
          </label>
          <div className={styles["login-input-group"]}>
            <Mail className={styles["login-input-icon"]} />
            <input
              id="login-email"
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="input-field h-12 pl-10"
            />
          </div>
        </div>

        <div className={styles["login-field"]}>
          <div className={styles["login-field-header"]}>
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <span className={styles["login-field-hint"]}>
              Secure sign-in
            </span>
          </div>
          <div className={styles["login-input-group"]}>
            <Lock className={styles["login-input-icon"]} />
            <input
              id="login-password"
              required
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="input-field h-12 pl-10 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className={styles["login-toggle-pw"]}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <label htmlFor="login-remember" className={styles["login-remember-row"]}>
          <input
            id="login-remember"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className={styles["login-remember-input"]}
          />
          <span
            aria-hidden="true"
            className={`${styles["login-remember-box"]} ${
              rememberMe ? styles["login-remember-box--checked"] : ""
            }`}
          >
            {rememberMe && <Check className="h-3 w-3 stroke-[3]" />}
          </span>
          <span className={styles["login-remember-label"]}>
            Remember me for 30 days
          </span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary btn-block h-12"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </AuthShell>
  );
}
