import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ChevronRight,
  MapPin,
  Package,
  PackageSearch,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import { useTranslation } from "../../hooks/useTranslation";
import ProductImage from "../../components/ProductImage/ProductImage";
import styles from "./OrdersPage.module.css";
const _pageRoot = styles.pageRoot;

const statusBadge = (status = "") => {
  const value = status.toLowerCase();
  if (
    value.includes("complete") ||
    value.includes("deliver") ||
    value.includes("paid") ||
    value.includes("done")
  ) {
    return "badge badge-success";
  }
  if (value.includes("cancel") || value.includes("refund") || value.includes("fail")) {
    return "badge badge-danger";
  }
  return "badge badge-accent";
};

export default function OrdersPage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((c) => c + 1);
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login?redirect=/orders");
      return;
    }

    let cancelled = false;
    async function fetchOrders() {
      try {
        const res = await api.get("/orders/");
        if (!cancelled) setOrders(res.data);
      } catch (err) {
        console.error("Failed to load orders:", err);
        if (!cancelled) {
          setError("We couldn't load your orders. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchOrders();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, navigate, retryCount]);

  if (loading) {
    return (
      <div className="container-page py-12">
        <div className="mb-8 h-10 w-56 animate-pulse rounded-xl bg-(--bg-surface-elevated)" />
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="skeleton h-56 rounded-[1.5rem]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10 transition-colors duration-200">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="transition-colors hover:text-(--accent-highlight)">
          {t("common.home")}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-(--text-secondary)">{t("nav.myOrders")}</span>
      </nav>

      <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">{t("orders.eyebrow")}</span>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em] text-(--text-primary) sm:text-5xl">
            {t("orders.title")}
          </h1>
          <p className="mt-3 text-sm text-(--text-muted)">
            {t("orders.subtitle")}
          </p>
        </div>
        {orders.length > 0 && (
          <span className="chip cursor-default hover:transform-none">
            <Package className="h-3.5 w-3.5" />
            {t("orders.orderCount", { count: orders.length })}
          </span>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className="surface-card mt-8 flex flex-col items-center justify-center rounded-[1.75rem] border-dashed px-6 py-20 text-center"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-(--danger-soft) text-(--danger)">
            <AlertCircle className="h-7 w-7" />
          </span>
          <h2 className="mt-5 text-2xl font-semibold text-(--text-primary)">
            {t("orders.unableTitle")}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-(--text-muted)">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="btn btn-primary mt-6"
          >
            <RefreshCw className="h-4 w-4" />
            {t("common.tryAgain")}
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="surface-card mt-8 flex flex-col items-center justify-center rounded-[1.75rem] border-dashed px-6 py-20 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-(--bg-surface-elevated) text-(--text-muted)">
            <PackageSearch className="h-7 w-7" />
          </span>
          <h2 className="mt-5 text-2xl font-semibold text-(--text-primary)">
            {t("orders.emptyTitle")}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-(--text-muted)">
            {t("orders.emptyDesc")}
          </p>
          <Link to="/products" className="btn btn-primary mt-6">
            {t("orders.startShopping")}
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => {
            const total = (order.lines || []).reduce(
              (sum, line) =>
                sum + parseFloat(line.product?.price || 0) * line.quantity,
              0
            );
            const itemCount = (order.lines || []).reduce(
              (sum, line) => sum + line.quantity,
              0
            );

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[1.5rem] border border-(--border-subtle) bg-(--bg-surface) shadow-(--shadow-card)"
              >
                {/* Header */}
                <div className="flex flex-col gap-3 border-b border-(--border-subtle) px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-semibold text-(--text-primary)">
                        {t("orders.orderNumber", { id: order.id })}
                      </h2>
                      <span className={statusBadge(order.status_display)}>
                        {order.status_display === "New"
                          ? t("orders.statusNew")
                          : order.status_display === "Paid"
                          ? t("orders.statusPaid")
                          : order.status_display === "Done"
                          ? t("orders.statusDone")
                          : order.status_display || t("orderSuccess.processing")}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-(--text-muted)">
                      {t("orders.placedOn", {
                        date: new Date(order.date_added).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        }),
                      })}
                    </p>
                  </div>
                  <p className="text-sm font-extrabold text-(--text-primary) sm:text-right">
                    ${total.toFixed(2)}
                  </p>
                </div>

                {/* Items */}
                <div className="divide-y divide-(--border-subtle)">
                  {(order.lines || []).map((line) => {
                    return (
                      <div
                        key={line.id}
                        className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-(--border-subtle) bg-(--bg-surface-muted) p-1.5">
                            <ProductImage
                              product={line.product}
                              alt={line.product?.name}
                              placeholderLabel=""
                              className="max-h-full max-w-full object-contain"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-bold text-(--text-secondary)">
                              {line.product?.name || "Product"}
                            </p>
                            <p className="mt-0.5 text-[10.5px] text-(--text-muted)">
                              {t("orders.qty", { qty: line.quantity })} · $
                              {parseFloat(line.product?.price || 0).toFixed(2)}{" "}
                              {t("common.each")}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-extrabold text-(--text-primary)">
                          $
                          {(
                            parseFloat(line.product?.price || 0) * line.quantity
                          ).toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Footer */}
                <div className="flex flex-col gap-3 bg-(--bg-surface-muted) px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <p className="flex items-start gap-2 text-[11px] leading-relaxed text-(--text-muted)">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--accent-highlight)" />
                    <span>
                      <span className="font-bold text-(--text-secondary)">
                        {t("orders.shipsTo")}
                      </span>{" "}
                      {order.shipping_name}, {order.shipping_address1},{" "}
                      {order.shipping_city}
                    </span>
                  </p>
                  <p className="shrink-0 text-[11px] font-semibold text-(--text-muted)">
                    {itemCount} {itemCount === 1 ? t("common.item") : t("common.items")}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
