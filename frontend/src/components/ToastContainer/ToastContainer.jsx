import React from "react";
import { CheckCircle2, AlertCircle, Info, X, ShoppingBag } from "lucide-react";
import { useToastStore } from "../../store/toastStore";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./ToastContainer.module.css";

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();
  const { t } = useTranslation();

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label={t("common.notifications")}
      aria-live="polite"
      className="pointer-events-none fixed left-4 right-4 top-4 z-[9999] flex flex-col gap-2.5 sm:left-auto sm:right-5 sm:top-5 sm:w-full sm:max-w-sm"
    >
      {toasts.map((toastItem) => {
        const isSuccess = toastItem.type === "success";
        const isError = toastItem.type === "error";

        return (
          <div
            key={toastItem.id}
            role={isError ? "alert" : "status"}
            className={`${styles["toast-item"]} pointer-events-auto relative overflow-hidden rounded-2xl border border-(--border-subtle) bg-(--bg-surface)/95 p-4 shadow-(--shadow-modal) backdrop-blur-md`}
          >
            <div className="flex items-start gap-3">
              {/* Icon */}
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isSuccess
                    ? "bg-(--success-soft) text-(--success)"
                    : isError
                    ? "bg-(--danger-soft) text-(--danger)"
                    : "bg-sky-500/10 text-sky-500"
                }`}
              >
                {isSuccess ? (
                  <CheckCircle2 className="h-[18px] w-[18px]" />
                ) : isError ? (
                  <AlertCircle className="h-[18px] w-[18px]" />
                ) : (
                  <Info className="h-[18px] w-[18px]" />
                )}
              </div>

              {/* Content */}
              <div className="min-w-0 flex-1 pt-0.5">
                <h4 className="text-[13px] font-bold leading-tight text-(--text-primary)">
                  {toastItem.title}
                </h4>
                {toastItem.message && (
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-(--text-muted)">
                    {toastItem.message}
                  </p>
                )}
                {toastItem.action && (
                  <button
                    onClick={() => {
                      toastItem.action.onClick();
                      removeToast(toastItem.id);
                    }}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-extrabold text-(--accent-highlight) transition-colors hover:text-(--accent-highlight-hover)"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {toastItem.action.label}
                  </button>
                )}
              </div>

              {/* Close */}
              <button
                onClick={() => removeToast(toastItem.id)}
                aria-label={t("common.dismissNotification")}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-(--text-muted) transition-colors hover:bg-(--bg-surface-muted) hover:text-(--text-primary)"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
