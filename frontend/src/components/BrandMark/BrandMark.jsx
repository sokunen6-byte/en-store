import React from "react";
import styles from "./BrandMark.module.css";

/**
 * EnStore transparent brand mark rendered across Navbar, Footer, and Auth pages.
 */
export default function BrandMark({ className = "" }) {
  return (
    <img
      src="/logo/logo.png?v=2"
      alt="EnStore logo"
      decoding="async"
      draggable={false}
      className={`${styles["brand-mark"]} ${className}`.trim()}
    />
  );
}
