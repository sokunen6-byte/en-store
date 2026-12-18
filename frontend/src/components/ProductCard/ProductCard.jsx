import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Check, Plus, Star } from "lucide-react";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import { useTranslation } from "../../hooks/useTranslation";
import ProductImage from "../ProductImage/ProductImage";
import styles from "./ProductCard.module.css";

export default function ProductCard({ product }) {
  const { t } = useTranslation();
  const { addToCart } = useCartStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const tags = product.tags || [];
  const visibleTags = tags.slice(0, 2);
  const extraTags = tags.length - visibleTags.length;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`);
      return;
    }
    if (adding || !product.in_stock) return;
    setAdding(true);
    const { ok, error } = await addToCart(product.id, 1);
    setAdding(false);
    if (ok) {
      setAdded(true);
      toast.success(
        t("common.addedToBasketTitle"),
        t("common.addedToBasketDesc", { name: product.name }),
        {
          label: t("common.viewCart"),
          onClick: () => navigate("/cart"),
        }
      );
      setTimeout(() => setAdded(false), 1600);
    } else {
      toast.error(t("common.couldNotAddTitle"), error || t("common.couldNotAddDesc"));
    }
  };

  return (
    <article className={`${styles["product-card"]} group`}>
      <div className={styles["product-card-body"]}>
        {/* Title */}
        <div className="mb-3 flex items-start justify-between gap-2 px-0.5">
          <h3 className={styles["product-card-title"]}>
            <Link
              to={`/products/${product.id}`}
              className="transition-colors hover:text-(--accent-highlight)"
            >
              {product.name}
            </Link>
          </h3>
          <Link
            to={`/products/${product.id}`}
            aria-label={`View ${product.name}`}
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-transparent text-(--text-muted) opacity-0 transition-all hover:border-(--border-subtle) hover:bg-(--bg-surface-elevated) hover:text-(--text-primary) group-hover:opacity-100"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Image */}
        <Link
          to={`/products/${product.id}`}
          className={styles["product-card-image-box"]}
        >
          <ProductImage
            product={product}
            alt={product.name}
            className="max-h-full max-w-full object-contain drop-shadow-sm transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          />

          {/* Stock badge */}
          <span
            className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full border px-2 py-[5px] text-[8.5px] font-extrabold uppercase tracking-[0.12em] backdrop-blur-md"
            style={{
              background: "color-mix(in srgb, var(--bg-surface) 88%, transparent)",
              borderColor: product.in_stock
                ? "color-mix(in srgb, var(--success) 28%, transparent)"
                : "color-mix(in srgb, var(--danger) 28%, transparent)",
              color: product.in_stock ? "var(--success)" : "var(--danger)",
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: product.in_stock ? "var(--success)" : "var(--danger)",
              }}
            />
            {product.in_stock ? t("common.inStock") : t("common.soldOut")}
          </span>

          {/* Hover cue */}
          <span className="absolute inset-x-2.5 bottom-2.5 translate-y-2 rounded-full bg-(--hero-ink)/90 px-3 py-2 text-center text-[9px] font-extrabold uppercase tracking-[0.16em] text-(--hero-text) opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            {t("common.viewDetails")}
          </span>
        </Link>

        {/* Tags & Rating */}
        <div className="mt-3 flex min-h-[1.35rem] flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleTags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full bg-(--bg-surface-elevated) px-2 py-0.5 text-[9.5px] font-bold text-(--text-secondary)"
              >
                {tag.name}
              </span>
            ))}
            {extraTags > 0 && (
              <span className="text-[9.5px] font-bold text-(--text-muted)">
                +{extraTags}
              </span>
            )}
          </div>

          {Number(product.review_count || 0) > 0 && (
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-(--bg-surface-elevated) px-2 py-0.5 text-[10px] font-extrabold text-(--text-primary)"
              aria-label={`Rated ${Number(product.average_rating || 0).toFixed(1)} out of 5 from ${product.review_count} reviews`}
            >
              <Star
                aria-hidden="true"
                className="h-3 w-3 fill-(--accent-highlight) text-(--accent-highlight)"
              />
              <span>{Number(product.average_rating || 0).toFixed(1)}</span>
              <span className="font-semibold text-(--text-secondary)">
                ({product.review_count})
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className={`${styles["product-card-footer"]} mt-auto`}>
        <div>
          <p className="text-[8.5px] font-extrabold uppercase tracking-[0.16em] text-(--text-muted)">
            {t("common.price")}
          </p>
          <p className={`${styles["product-card-price"]} mt-0.5 leading-none`}>
            ${parseFloat(product.price).toFixed(2)}
          </p>
        </div>

        <button
          onClick={handleAdd}
          disabled={!product.in_stock || adding}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[11.5px] font-extrabold transition-all ${
            added
              ? "bg-emerald-600 text-white"
              : product.in_stock
              ? "bg-(--accent-cta) text-(--accent-cta-text) hover:bg-(--accent-cta-hover) active:scale-[0.97]"
              : "cursor-not-allowed bg-(--bg-surface-elevated) text-(--text-muted)"
          }`}
        >
          {added ? (
            <>
              <Check className="h-3.5 w-3.5 stroke-[2.6]" />
              {t("common.added")}
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
              {product.in_stock ? t("common.add") : t("common.soldOut")}
            </>
          )}
        </button>
      </div>
    </article>
  );
}
