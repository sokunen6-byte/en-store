import React from "react";
import styles from "./BrandMark.module.css";

/**
 * Crisp vector version of the BoutiqueNow "EN" mark.
 * The raster logo carried a lot of fine detail, which turned soft
 * at navbar size. The disc, ring and letterforms are drawn here so
 * the mark stays sharp at every size and in both themes.
 */
export default function BrandMark({ className = "" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className={`${styles["brand-mark"]} ${className}`.trim()}
    >
      <circle cx="24" cy="24" r="23" fill="#030505" />
      <circle
        cx="24"
        cy="24"
        r="23"
        fill="none"
        stroke="#F7F4EF"
        strokeWidth="1.4"
      />
      <g fill="#F05253">
        {/* E */}
        <path d="M11.5 14.7h11v2.4h-8.6v5.4h6.7v2.4h-6.7v4.2h8.6v2.4h-11z" />
        {/* N */}
        <path d="M24 14.7h2.4v16.8H24zM33.9 14.7h2.4v16.8h-2.4zM26.4 14.7h3.2l6.7 16.8h-3.2z" />
      </g>
    </svg>
  );
}
