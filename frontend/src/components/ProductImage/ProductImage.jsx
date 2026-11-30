import React, { useMemo, useState } from "react";
import { ImageOff } from "lucide-react";
import styles from "./ProductImage.module.css";

/**
 * Build the ordered list of image URLs to try for a product.
 * A specific image (e.g. the active gallery shot) is tried first,
 * then every image + thumbnail the product has.
 */
function buildCandidates(product, image) {
  const urls = [];

  const push = (value) => {
    if (typeof value !== "string") return;
    const url = value.trim();
    if (!url || urls.includes(url)) return;
    urls.push(url);
  };

  if (typeof image === "string") {
    push(image);
  } else if (image) {
    push(image.image_url);
    push(image.thumbnail_url);
  }

  const images = Array.isArray(product?.images) ? product.images : [];
  for (const item of images) {
    push(item?.image_url);
    push(item?.thumbnail_url);
  }

  return urls;
}

/**
 * ProductImage
 * Renders the first product image that actually loads. When a URL fails,
 * it automatically advances to the next candidate (another image of the
 * same product). If every candidate fails, a branded placeholder is shown
 * instead of a broken image icon.
 */
export default function ProductImage({
  product,
  image = null,
  alt = "",
  className = "",
  placeholderLabel = "No image",
  placeholderClassName = "",
  loading = "lazy",
  minDimension = 120,
  ...imgProps
}) {
  const candidates = useMemo(
    () => buildCandidates(product, image),
    [product, image]
  );
  const signature = candidates.join("\u0000");

  const [state, setState] = useState({ signature, index: 0 });

  // Reset to the first candidate when the requested product/image changes.
  const index = state.signature === signature ? state.index : 0;
  const src = index < candidates.length ? candidates[index] : null;

  const handleError = () => {
    setState((prev) => {
      const base = prev.signature === signature ? prev.index : 0;
      return { signature, index: base + 1 };
    });
  };

  // Treat tiny placeholder files (e.g. a solid 100x100 swatch) as broken so
  // the storefront moves on to a real image instead of showing a blurry block.
  const handleLoad = (event) => {
    if (!minDimension) return;
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (
      naturalWidth > 0 &&
      naturalHeight > 0 &&
      naturalWidth < minDimension &&
      naturalHeight < minDimension
    ) {
      handleError();
    }
  };

  if (!src) {
    return (
      <span
        className={`flex h-full w-full flex-col items-center justify-center gap-1.5 text-(--text-muted) ${styles["product-image-placeholder"]} ${placeholderClassName}`}
        role="img"
        aria-label={alt ? `${alt} — image unavailable` : "Image unavailable"}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-(--bg-surface)/70 ring-1 ring-(--border-subtle)">
          <ImageOff className="h-4 w-4" aria-hidden="true" />
        </span>
        {placeholderLabel && (
          <span className="text-[9px] font-extrabold uppercase tracking-[0.14em]">
            {placeholderLabel}
          </span>
        )}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onLoad={handleLoad}
      onError={handleError}
      className={className}
      {...imgProps}
    />
  );
}
