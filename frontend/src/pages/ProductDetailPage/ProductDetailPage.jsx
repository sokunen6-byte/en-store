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
} from "lucide-react";
import api from "../../services/api";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import ProductDetailSkeleton from "../../components/ProductDetailSkeleton/ProductDetailSkeleton";
import ProductImage from "../../components/ProductImage/ProductImage";
import styles from "./ProductDetailPage.module.css";
const _pageRoot = styles.pageRoot;

const PERKS = [
  { icon: Truck, title: "Fast delivery", text: "Ships in 1–3 days" },
  { icon: ShieldCheck, title: "Authentic", text: "Quality guaranteed" },
  { icon: RotateCcw, title: "Easy returns", text: "30-day window" },
];

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCartStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [product, setProduct] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    async function fetchProduct() {
      try {
        const res = await api.get(`/products/${id}/`);
        setProduct(res.data);
        setActiveIndex(0);
      } catch (err) {
        console.error("Failed to load product detail:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/products/${id}`)}`);
      return;
    }
    if (!product?.in_stock || adding) return;
    setAdding(true);
    const ok = await addToCart(product.id, quantity);
    setAdding(false);
    if (ok) {
      setAdded(true);
      toast.success(
        "Added to basket",
        `${quantity} × "${product.name}" is now in your cart.`,
        {
          label: "View cart",
          onClick: () => navigate("/cart"),
        }
      );
      setTimeout(() => setAdded(false), 2000);
    } else {
      toast.error("Could not add item", "Please try again in a moment.");
    }
  };

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="container-page flex flex-col items-center justify-center py-24 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-(--bg-surface-elevated) text-(--text-muted)">
          <PackageSearch className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-3xl font-semibold text-(--text-primary)">
          Product not found
        </h1>
        <p className="mt-2 text-sm text-(--text-muted)">
          This piece may have moved or is no longer available.
        </p>
        <Link to="/products" className="btn btn-primary mt-6">
          <ArrowLeft className="h-4 w-4" />
          Back to the collection
        </Link>
      </div>
    );
  }

  const primaryTag = product.tags?.[0];
  const activeImage =
    product.images?.[activeIndex] || product.images?.[0] || null;

  return (
    <div className="container-page py-8 transition-colors duration-200 sm:py-10">
      {/* Breadcrumb */}
      <nav className="mb-7 flex items-center gap-1.5 overflow-hidden text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="shrink-0 transition-colors hover:text-(--accent-highlight)">
          Home
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <Link
          to="/products"
          className="shrink-0 transition-colors hover:text-(--accent-highlight)"
        >
          Shop
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <span className="truncate text-(--text-secondary)">{product.name}</span>
      </nav>

      <div className="grid items-start gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14">
        {/* ── Gallery ─────────────────────────────────── */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-[1.75rem] border border-(--border-subtle) bg-(--bg-surface) p-6 shadow-(--shadow-card) sm:p-9">
            <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-(--accent-soft) blur-2xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-(--bg-surface-elevated) blur-2xl" />

            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[1.25rem] border border-(--border-subtle) bg-gradient-to-br from-(--bg-surface-muted) to-(--bg-surface-elevated) p-6 sm:p-10">
              <ProductImage
                product={product}
                image={activeImage}
                alt={product.name}
                loading="eager"
                className="max-h-full max-w-full object-contain drop-shadow-lg"
                placeholderLabel="No image available"
              />

              <span
                className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] backdrop-blur-md ${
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
                {product.in_stock ? "In stock" : "Sold out"}
              </span>

              {primaryTag && (
                <span className="absolute right-4 top-4 rounded-full bg-(--bg-surface)/85 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-(--text-secondary) backdrop-blur-md">
                  {primaryTag.name}
                </span>
              )}
            </div>
          </div>

          {/* Thumbnails */}
          {product.images?.length > 1 && (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((img, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={img.id}
                    onClick={() => setActiveIndex(index)}
                    aria-label="View product image"
                    className={`flex h-[4.75rem] w-[4.75rem] shrink-0 items-center justify-center rounded-2xl border-2 bg-(--bg-surface) p-2 transition-all ${
                      isActive
                        ? "border-(--accent-highlight) bg-(--accent-soft) shadow-sm"
                        : "border-(--border-subtle) opacity-75 hover:border-(--border-strong) hover:opacity-100"
                    }`}
                  >
                    <ProductImage
                      product={product}
                      image={img}
                      alt=""
                      placeholderLabel=""
                      className="max-h-full max-w-full object-contain"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Details ─────────────────────────────────── */}
        <div className="lg:sticky lg:top-28">
          {product.tags?.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {product.tags.map((tag) => (
                <span key={tag.id} className="badge badge-accent normal-case tracking-normal">
                  {tag.name}
                </span>
              ))}
            </div>
          )}

          <h1 className="text-[2.15rem] font-semibold leading-[1.1] tracking-[-0.03em] text-(--text-primary) sm:text-[2.75rem]">
            {product.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <p className="font-heading text-4xl font-semibold text-(--text-primary)">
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
              {product.in_stock ? "Ready to ship" : "Out of stock"}
            </span>
          </div>

          {/* Description */}
          {product.description && (
            <div className="mt-6 rounded-2xl border border-(--border-subtle) bg-(--bg-surface-muted) p-5">
              <h2 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-(--text-muted)">
                The details
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-(--text-secondary)">
                {product.description}
              </p>
            </div>
          )}

          {/* Quantity & Add */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="field-label !mb-0">Quantity</span>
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
              className={`flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-extrabold shadow-lg transition-all ${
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
                  Added to cart
                </>
              ) : !isAuthenticated && product.in_stock ? (
                <>
                  <Lock className="h-4 w-4 stroke-[2.5]" />
                  Sign in to order — $
                  {(parseFloat(product.price) * quantity).toFixed(2)}
                </>
              ) : product.in_stock ? (
                <>
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  Add to cart — $
                  {(parseFloat(product.price) * quantity).toFixed(2)}
                </>
              ) : (
                "Currently unavailable"
              )}
            </button>

            {!isAuthenticated && (
              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-(--text-muted)">
                <Eye className="h-3 w-3 text-(--accent-highlight)" />
                Guest view mode ·{" "}
                <Link
                  to={`/login?redirect=${encodeURIComponent(`/products/${id}`)}`}
                  className="font-bold text-(--accent-highlight) hover:underline"
                >
                  Log in
                </Link>{" "}
                or{" "}
                <Link
                  to={`/register?redirect=${encodeURIComponent(`/products/${id}`)}`}
                  className="font-bold text-(--accent-highlight) hover:underline"
                >
                  Create account
                </Link>{" "}
                to order
              </p>
            )}

            <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-(--text-muted)">
              <ShieldCheck className="h-3.5 w-3.5 text-(--success)" />
              Secure checkout · Free delivery over $50
            </p>
          </div>

          {/* Perks */}
          <div className="mt-7 grid grid-cols-1 gap-2.5 border-t border-(--border-subtle) pt-6 sm:grid-cols-3">
            {PERKS.map((perk) => {
              const Icon = perk.icon;
              return (
                <div
                  key={perk.title}
                  className="flex items-center gap-2.5 rounded-xl border border-(--border-subtle) bg-(--bg-surface) px-3 py-2.5"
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
    </div>
  );
}
