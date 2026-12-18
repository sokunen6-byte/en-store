import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  Minus,
  PackageSearch,
  Plus,
  Check,
  ShieldCheck,
  Truck,
  RotateCcw,
  Lock,
  Eye,
  Star,
} from "lucide-react";
import api from "../../services/api";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import { useTranslation } from "../../hooks/useTranslation";
import ProductDetailSkeleton from "../../components/ProductDetailSkeleton/ProductDetailSkeleton";
import ProductCard from "../../components/ProductCard/ProductCard";
import ProductImage from "../../components/ProductImage/ProductImage";
import ProductTurntableViewer from "../../components/ProductTurntableViewer/ProductTurntableViewer";
import ProductReviews from "../../components/ProductReviews/ProductReviews";
import styles from "./ProductDetailPage.module.css";
const _pageRoot = styles.pageRoot;

export default function ProductDetailPage() {
  const { t } = useTranslation();
  const perks = [
    { icon: Truck, title: t("productDetail.perk1Title"), text: t("productDetail.perk1Text") },
    { icon: ShieldCheck, title: t("productDetail.perk2Title"), text: t("productDetail.perk2Text") },
    { icon: RotateCcw, title: t("productDetail.perk3Title"), text: t("productDetail.perk3Text") },
  ];
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCartStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [ratingSummary, setRatingSummary] = useState({
    average_rating: 0,
    review_count: 0,
  });

  useEffect(() => {
    let cancelled = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    async function fetchProduct() {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await api.get(`/products/${id}/`);
        if (cancelled) return;
        const current = res.data;
        setProduct(current);
        setRatingSummary({
          average_rating: Number(current.average_rating || 0),
          review_count: Number(current.review_count || 0),
        });
        setActiveIndex(0);
        setQuantity(1);

        const tagSlug = current?.tags?.[0]?.slug;
        const relRes = await api.get("/products/", {
          params: tagSlug ? { tag: tagSlug } : {},
        });
        if (cancelled) return;
        let candidates = (relRes.data || []).filter((p) => p.id !== current.id);
        if (candidates.length < 4 && tagSlug) {
          const allRes = await api.get("/products/");
          if (cancelled) return;
          const seen = new Set([current.id, ...candidates.map((p) => p.id)]);
          for (const item of allRes.data || []) {
            if (!seen.has(item.id)) {
              candidates.push(item);
              seen.add(item.id);
            }
          }
        }
        setRelatedProducts(candidates.slice(0, 4));
      } catch (err) {
        console.error("Failed to load product detail:", err);
        if (!cancelled) {
          if (err.response?.status === 404) {
            setProduct(null);
          } else {
            setFetchError("Unable to load product details. Please check your connection and try again.");
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchProduct();
    return () => {
      cancelled = true;
    };
  }, [id, retryCount]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/products/${id}`)}`);
      return;
    }
    if (!product?.in_stock || adding) return;
    setAdding(true);
    const { ok, error } = await addToCart(product.id, quantity);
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
      setTimeout(() => setAdded(false), 2000);
    } else {
      toast.error(t("common.couldNotAddTitle"), error || t("common.couldNotAddDesc"));
    }
  };

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (fetchError) {
    return (
      <div className="container-page flex flex-col items-center justify-center py-24 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-(--danger-soft) text-(--danger)">
          <PackageSearch className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-3xl font-semibold text-(--text-primary)">
          {t("productDetail.somethingWrong")}
        </h1>
        <p className="mt-2 max-w-md text-sm text-(--text-muted)">
          {fetchError}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="btn btn-primary"
          >
            {t("common.tryAgain")}
          </button>
          <Link to="/products" className="btn btn-outline">
            <ArrowLeft className="h-4 w-4" />
            {t("productDetail.backToCollection")}
          </Link>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-page flex flex-col items-center justify-center py-24 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-(--bg-surface-elevated) text-(--text-muted)">
          <PackageSearch className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-3xl font-semibold text-(--text-primary)">
          {t("productDetail.notFoundTitle")}
        </h1>
        <p className="mt-2 text-sm text-(--text-muted)">
          {t("productDetail.notFoundDesc")}
        </p>
        <Link to="/products" className="btn btn-primary mt-6">
          <ArrowLeft className="h-4 w-4" />
          {t("productDetail.backToCollection")}
        </Link>
      </div>
    );
  }

  const primaryTag = product.tags?.[0];
  const hasMultipleAngles = (product.images?.length || 0) > 1;
  const activeImage =
    product.images?.[activeIndex] || product.images?.[0] || null;

  return (
    <div className="container-page py-4 transition-colors duration-200 sm:py-6">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-1.5 overflow-hidden text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="shrink-0 transition-colors hover:text-(--accent-highlight)">
          {t("common.home")}
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <Link
          to="/products"
          className="shrink-0 transition-colors hover:text-(--accent-highlight)"
        >
          {t("common.shop")}
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <span className="truncate text-(--text-secondary)">{product.name}</span>
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
        {/* ── Gallery ─────────────────────────────────── */}
        <div>
          <div className="relative overflow-hidden rounded-[1.5rem] border border-(--border-subtle) bg-(--bg-surface) p-3.5 shadow-(--shadow-card) sm:p-5">
            <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-(--accent-soft) blur-2xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-(--bg-surface-elevated) blur-2xl" />

            <div className="relative flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div
                className={`relative flex aspect-[4/3] w-full min-w-0 flex-1 items-center justify-center overflow-hidden rounded-[1.15rem] border border-(--border-subtle) bg-gradient-to-br from-(--bg-surface-muted) to-(--bg-surface-elevated) sm:aspect-square lg:aspect-auto lg:h-[clamp(420px,62vh,640px)] ${
                  hasMultipleAngles ? "" : "p-5 sm:p-8"
                }`}
              >
                {hasMultipleAngles ? (
                  <ProductTurntableViewer
                    images={product.images}
                    activeIndex={activeIndex}
                    onIndexChange={setActiveIndex}
                    alt={product.name}
                  />
                ) : (
                  <ProductImage
                    product={product}
                    image={activeImage}
                    alt={product.name}
                    loading="eager"
                    className="max-h-full max-w-full object-contain drop-shadow-lg"
                    placeholderLabel="No image available"
                  />
                )}

                <span
                  className={`pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] backdrop-blur-md sm:left-4 sm:top-4 ${
                    product.in_stock
                      ? "border-(--success)/25 bg-(--bg-surface)/85 text-(--success)"
                      : "border-(--danger)/25 bg-(--bg-surface)/85 text-(--danger)"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      background: product.in_stock
                        ? "var(--success)"
                        : "var(--danger)",
                    }}
                  />
                  {product.in_stock ? t("common.inStock") : t("common.soldOut")}
                </span>

                {primaryTag && (
                  <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-(--bg-surface)/85 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-(--text-secondary) backdrop-blur-md sm:right-4 sm:top-4">
                    {primaryTag.name}
                  </span>
                )}
              </div>

              {/* Vertical angle thumbnail rail on right side of viewer */}
              {hasMultipleAngles && (
                <div className="no-scrollbar flex shrink-0 flex-row gap-2 overflow-x-auto sm:w-[4.15rem] sm:flex-col sm:justify-center sm:gap-1.5 sm:overflow-y-auto sm:overflow-x-hidden lg:h-[clamp(420px,62vh,640px)]">
                  {product.images.map((img, index) => {
                    const isActive = index === activeIndex;
                    const deg = Math.round((index / product.images.length) * 360);
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        title={`View ${deg}° angle`}
                        aria-label={`View ${deg} degree product angle`}
                        aria-pressed={isActive}
                        className={`group relative flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 transition-all duration-200 sm:h-auto sm:w-full sm:flex-1 sm:min-h-[2.75rem] sm:max-h-[3.85rem] ${
                          isActive
                            ? "border-2 border-(--accent-highlight) ring-2 ring-(--accent-soft) shadow-sm"
                            : "border border-(--border-subtle) opacity-75 hover:border-(--border-strong) hover:opacity-100"
                        }`}
                      >
                        <ProductImage
                          product={product}
                          image={img}
                          alt=""
                          placeholderLabel=""
                          className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-105"
                        />
                        {isActive && (
                          <span
                            className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-(--accent-highlight)"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Details ─────────────────────────────────── */}
        <div className="lg:sticky lg:top-24">
          {product.tags?.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {product.tags.map((tag) => (
                <span key={tag.id} className="badge badge-accent normal-case tracking-normal">
                  {tag.name}
                </span>
              ))}
            </div>
          )}

          <h1 className="text-[1.75rem] font-semibold leading-[1.08] tracking-[-0.03em] text-(--text-primary) sm:text-[2.2rem] xl:text-[2.5rem]">
            {product.name}
          </h1>

          <a
            href="#reviews"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-(--text-secondary) transition-colors hover:text-(--accent-highlight)"
          >
            <Star
              aria-hidden="true"
              className={`h-3.5 w-3.5 ${
                ratingSummary.review_count > 0
                  ? "fill-(--accent-highlight) text-(--accent-highlight)"
                  : "text-(--border-strong)"
              }`}
            />
            {ratingSummary.review_count > 0 ? (
              <>
                <span className="text-(--text-primary)">
                  {Number(ratingSummary.average_rating).toFixed(1)}
                </span>
                <span>
                  {t("productDetail.reviewsCount", { count: ratingSummary.review_count })}
                </span>
              </>
            ) : (
              <span>{t("productDetail.noReviewsYet")}</span>
            )}
          </a>

          <div className="mt-2.5 flex flex-wrap items-center gap-3.5">
            <p className="font-heading text-3xl font-semibold text-(--text-primary) sm:text-4xl">
              ${parseFloat(product.price).toFixed(2)}
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] ${
                product.in_stock
                  ? "border-(--success)/25 bg-(--success-soft) text-(--success)"
                  : "border-(--danger)/25 bg-(--danger-soft) text-(--danger)"
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  background: product.in_stock
                    ? "var(--success)"
                    : "var(--danger)",
                }}
              />
              {product.in_stock ? t("productDetail.readyToShip") : t("productDetail.outOfStock")}
            </span>
          </div>

          {/* Description */}
          {product.description && (
            <div className="mt-5 rounded-2xl border border-(--border-subtle) bg-(--bg-surface-muted) p-5">
              <h2 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-(--text-muted)">
                {t("productDetail.detailsTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
                {product.description}
              </p>
            </div>
          )}

          {/* Quantity & Add */}
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="field-label !mb-0">{t("productDetail.quantity")}</span>
              <div className="flex items-center rounded-full border border-(--border-subtle) bg-(--bg-surface) p-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-(--text-muted) transition-colors hover:bg-(--bg-surface-elevated) hover:text-(--text-primary) disabled:opacity-30"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-extrabold text-(--text-primary)">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-(--text-muted) transition-colors hover:bg-(--bg-surface-elevated) hover:text-(--text-primary)"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={!product.in_stock || adding}
              className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold shadow-lg transition-all ${
                added
                  ? "bg-emerald-600 text-white"
                  : product.in_stock
                  ? "bg-(--accent-cta) text-(--accent-cta-text) hover:bg-(--accent-cta-hover) active:scale-[0.99]"
                  : "cursor-not-allowed bg-(--bg-surface-elevated) text-(--text-muted) shadow-none"
              }`}
            >
              {added ? (
                <>
                  <Check className="h-5 w-5 stroke-[2.5]" />
                  {t("productDetail.addedToCart")}
                </>
              ) : !isAuthenticated && product.in_stock ? (
                <>
                  <Lock className="h-4 w-4 stroke-[2.5]" />
                  {t("productDetail.signInToOrder", {
                    total: (parseFloat(product.price) * quantity).toFixed(2),
                  })}
                </>
              ) : product.in_stock ? (
                <>
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  {t("productDetail.addToCart", {
                    total: (parseFloat(product.price) * quantity).toFixed(2),
                  })}
                </>
              ) : (
                t("productDetail.unavailable")
              )}
            </button>

            {!isAuthenticated && (
              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-(--text-muted)">
                <Eye className="h-3 w-3 text-(--accent-highlight)" />
                {t("productDetail.guestPrefix")}{" "}
                <Link
                  to={`/login?redirect=${encodeURIComponent(`/products/${id}`)}`}
                  className="font-bold text-(--accent-highlight) hover:underline"
                >
                  {t("nav.login")}
                </Link>{" "}
                {t("productDetail.or")}{" "}
                <Link
                  to={`/register?redirect=${encodeURIComponent(`/products/${id}`)}`}
                  className="font-bold text-(--accent-highlight) hover:underline"
                >
                  {t("nav.register")}
                </Link>{" "}
                {t("productDetail.toOrder")}
              </p>
            )}

            <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-(--text-muted)">
              <ShieldCheck className="h-3.5 w-3.5 text-(--success)" />
              {t("productDetail.secureLine")}
            </p>
          </div>

          {/* Perks */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-(--border-subtle) pt-4 sm:grid-cols-3">
            {perks.map((perk) => {
              const Icon = perk.icon;
              return (
                <div
                  key={perk.title}
                  className="flex items-center gap-2.5 rounded-xl border border-(--border-subtle) bg-(--bg-surface) px-3 py-2"
                >
                  <Icon className="h-4 w-4 shrink-0 text-(--accent-highlight)" />
                  <div className="leading-tight">
                    <p className="text-[11px] font-extrabold text-(--text-primary)">
                      {perk.title}
                    </p>
                    <p className="mt-0.5 text-[10px] text-(--text-muted)">
                      {perk.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <ProductReviews
        productId={product.id}
        onSummaryChange={setRatingSummary}
      />

      {/* More from the collection */}
      {relatedProducts.length > 0 && (
        <section className="mt-10 border-t border-(--border-subtle) pt-8 sm:mt-12 sm:pt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="eyebrow">{t("productDetail.pairingsEyebrow")}</span>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-(--text-primary) sm:text-3xl">
                {t("productDetail.moreFromCollection")}
              </h2>
            </div>
            <Link
              to="/products"
              className="text-xs font-extrabold uppercase tracking-[0.14em] text-(--accent-highlight) transition-colors hover:underline"
            >
              {t("productDetail.browseAll")}
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
