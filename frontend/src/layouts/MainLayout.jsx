import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import "./MainLayout.css";

/**
 * Main application layout shell with header, responsive main area, and footer
 */
export default function MainLayout() {
  return (
    <div className="main-layout transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-(--accent-cta) focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-(--accent-cta-text)"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="main-layout__content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
