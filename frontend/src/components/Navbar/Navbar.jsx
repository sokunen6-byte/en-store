import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LogOut,
  Package,
  Menu,
  X,
  Sun,
  Moon,
  Sparkles,
  ShoppingBag,
  Search,
  Home,
  Info,
  Mail,
  ArrowRight,
  CreditCard,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { THEMES, getStoredTheme, applyTheme } from "../../styles/tokens";
import BrandMark from "../BrandMark/BrandMark";
import GooeyNav from "../GooeyNav/GooeyNav";
import CurvedLoop from "../CurvedLoop/CurvedLoop";
import styles from "./Navbar.module.css";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/payment", label: "Payment" },
  { to: "/about-us", label: "About" },
  { to: "/contact-us", label: "Contact" },
];

export default function Navbar() {
  const { user, isAuthenticated, logout, fetchProfile } = useAuthStore();
  const { totalItems, fetchCart } = useCartStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(getStoredTheme());
  const [scrolled, setScrolled] = useState(false);

  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setMobileMenuOpen(false);
  }

  useEffect(() => {
    fetchProfile();
    fetchCart();

    const handleThemeChange = (e) => setCurrentTheme(e.detail);
    const handleScroll = () => setScrolled(window.scrollY > 8);

    handleScroll();
    window.addEventListener("boutique_theme_change", handleThemeChange);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("boutique_theme_change", handleThemeChange);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [fetchProfile, fetchCart]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const cycleTheme = () => {
    const next = currentTheme === THEMES.LIGHT ? THEMES.DARK : THEMES.LIGHT;
    applyTheme(next);
  };

  const isActive = (path) => {
    if (path === "/" && location.pathname === "/") return true;
    if (
      path === "/payment" &&
      (location.pathname === "/payment" || location.pathname === "/cart")
    ) {
      return true;
    }
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  const displayName =
    user?.first_name || user?.email?.split("@")[0] || "Account";
  const initial = displayName.charAt(0).toUpperCase();
  const isDark = currentTheme === THEMES.DARK;

  const currentGooeyIndex = NAV_LINKS.findIndex((link) => {
    if (link.to === "/") return location.pathname === "/";
    if (link.to === "/payment") {
      return location.pathname === "/payment" || location.pathname === "/cart";
    }
    return location.pathname.startsWith(link.to);
  });
  const activeGooeyIndex = currentGooeyIndex >= 0 ? currentGooeyIndex : 0;

  const gooeyItems = NAV_LINKS.map((link) => ({
    label: link.label,
    href: link.to,
  }));

  return (
    <>
      {/* ── Announcement strip ───────────────────────── */}
      <div className={styles["navbar-announcement"]}>
        <div className={styles["navbar-announcement-container"]}>
          <p className={styles["navbar-announcement-text"]}>
            <Sparkles className="h-3 w-3 text-(--accent-highlight)" />
            <span className="text-(--hero-text)">Complimentary delivery</span>
            on orders over $50
          </p> 
          <div className={styles["navbar-announcement-center"]}>
            <CurvedLoop
              marqueeText=" Welcome    to     EnStore   ✦   "
              shape="arc"
              speed={2.6}
              curveAmount={-20}
              direction="left"
              fontSize={84}
              fontWeight={700}
              letterSpacing={-2}
              separator=""
              outline={false}
              scrollBoost={1}
              edgeFade={0.25}
              interactive={true}
              pauseOnHover={false}
              separatorColor={null}
              color="var(--accent-highlight, #f5bd6c)"
              jacketClassName="curved-loop-announcement"
            />
          </div>
          <div className={styles["navbar-announcement-links"]}>
            <Link to="/orders" className="transition-colors hover:text-(--hero-text)">
              Track order
            </Link>
            <span className="h-2.5 w-px bg-white/20" />
            <Link
              to="/contact-us"
              className="transition-colors hover:text-(--hero-text)"
            >
              Help
            </Link>
          </div>
        </div>
      </div>

      {/* ── Main navigation ──────────────────────────── */}
      <header
        className={`${styles["navbar-header"]} ${
          scrolled
            ? styles["navbar-header--scrolled"]
            : styles["navbar-header--transparent"]
        }`}
      >
        <div className="container-page">
          <div className={styles["navbar-bar"]}>
            {/* Brand */}
            <Link to="/" className={`group ${styles["navbar-brand"]}`}>
              <BrandMark className="h-10 w-10 shrink-0 transition-transform duration-300 group-hover:-rotate-6" />
              <span className="leading-none">
                <span className={styles["navbar-brand-title"]}>
                  En
                  <span className="italic text-(--accent-highlight)">Store</span>
                </span>
                <span className={styles["navbar-brand-subtitle"]}>
                  Curated everyday goods
                </span>
              </span>
            </Link>

            {/* Desktop Gooey Nav */}
            <div className="hidden items-center lg:flex">
              <GooeyNav
                items={gooeyItems}
                activeIndex={activeGooeyIndex}
                onChange={(index, item) => {
                  if (item?.href) navigate(item.href);
                }}
                theme={isDark ? "dark" : "light"}
                color={isDark ? "#f08804" : "#131921"}
                activeTextColor={isDark ? "#0A0A0A" : "#7fecff"}
                size="md"
                frame={true}
                particleCount={16}
                spread={52}
                animationTime={580}
                timeVariance={260}
                gooeyness={0.5}
                wobble={0.35}
                hoverEffect={true}
              />
            </div>

            {/* Desktop actions */}
            <div className="hidden items-center gap-2.5 lg:flex">
              <div className={styles["navbar-utility-dock"]}>
                <Link
                  to="/products"
                  title="Search the collection"
                  aria-label="Search the collection"
                  className={`group ${styles["navbar-utility-btn"]}`}
                >
                  <Search className="h-[16px] w-[16px] transition-transform duration-200 group-hover:scale-110" />
                </Link>

                <span className={styles["navbar-utility-sep"]} aria-hidden="true" />

                <button
                  type="button"
                  onClick={cycleTheme}
                  title={`Switch to ${isDark ? "light" : "dark"} mode`}
                  aria-label="Toggle color theme"
                  className={`group ${styles["navbar-utility-btn"]}`}
                >
                  {isDark ? (
                    <Sun className="h-[16px] w-[16px] text-(--accent-highlight) transition-transform duration-300 group-hover:rotate-45" />
                  ) : (
                    <Moon className="h-[16px] w-[16px] transition-transform duration-300 group-hover:-rotate-12" />
                  )}
                </button>
              </div>

              {/* Amazon-Style Cart Button */}
              <Link
                to="/cart"
                className="flex items-end bg-[#131921] hover:bg-[#232f3e] hover:border-[#f08804] border border-[#131921] text-white px-3 py-1.5 rounded-md transition-all shadow-[0_1px_3px_rgba(19,25,33,0.15)] group"
                title="Shopping Cart"
              >
                <div className="relative inline-block w-[38px] h-[28px] mr-1">
                  <svg
                    viewBox="0 0 38 28"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full block"
                  >
                    <path
                      d="M 2 5 L 8 5 L 13 18 L 28 18 L 33 8"
                      stroke="#ffffff"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="14" cy="24" r="2.2" fill="#ffffff" />
                    <circle cx="26" cy="24" r="2.2" fill="#ffffff" />
                  </svg>
                  <span className="absolute top-[0px] left-[10px] w-[18px] text-center text-[13px] font-bold leading-[14px] text-[#f08804] select-none">
                    {totalItems || 0}
                  </span>
                </div>
                <span className="text-[13px] font-bold text-white leading-[16px] group-hover:text-[#f08804] transition-colors pb-[1px]">
                  Cart
                </span>
              </Link>

              <span className={styles["navbar-action-divider"]} aria-hidden="true" />

              {isAuthenticated ? (
                <div className="flex items-center gap-2">
                  <div className={styles["navbar-user-chip"]}>
                    <span className={styles["navbar-user-avatar"]}>
                      {initial}
                    </span>
                    <span className="max-w-[84px] truncate text-xs font-bold text-(--text-secondary)">
                      {displayName}
                    </span>
                  </div>

                  <div className={styles["navbar-utility-dock"]}>
                    <Link
                      to="/orders"
                      title="My orders"
                      aria-label="My orders"
                      className={styles["navbar-utility-btn"]}
                    >
                      <Package className="h-[16px] w-[16px]" />
                    </Link>

                    <span className={styles["navbar-utility-sep"]} aria-hidden="true" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      title="Log out"
                      aria-label="Log out"
                      className={`${styles["navbar-utility-btn"]} ${styles["navbar-utility-btn--danger"]}`}
                    >
                      <LogOut className="h-[15px] w-[15px]" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className={styles["navbar-auth-dock"]}>
                  <Link
                    to="/login"
                    className={styles["navbar-auth-login"]}
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className={`group ${styles["navbar-auth-signup"]}`}
                  >
                    <span>Create account</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile actions */}
            <div className="flex items-center gap-2 lg:hidden">
              <div className={styles["navbar-utility-dock"]}>
                <button
                  type="button"
                  onClick={cycleTheme}
                  aria-label="Toggle color theme"
                  className={styles["navbar-utility-btn"]}
                >
                  {isDark ? (
                    <Sun className="h-4 w-4 text-(--accent-highlight)" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
              </div>

              <Link
                to="/cart"
                aria-label={`Cart with ${totalItems || 0} items`}
                className="flex items-end bg-[#131921] text-white px-2.5 py-1 rounded-md border border-[#131921]"
              >
                <div className="relative inline-block w-[32px] h-[24px] mr-1">
                  <svg
                    viewBox="0 0 38 28"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full block"
                  >
                    <path
                      d="M 2 5 L 8 5 L 13 18 L 28 18 L 33 8"
                      stroke="#ffffff"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="14" cy="24" r="2.2" fill="#ffffff" />
                    <circle cx="26" cy="24" r="2.2" fill="#ffffff" />
                  </svg>
                  <span className="absolute top-[0px] left-[8px] w-[16px] text-center text-[11px] font-bold leading-[12px] text-[#f08804] select-none">
                    {totalItems || 0}
                  </span>
                </div>
                <span className="text-xs font-bold text-white">Cart</span>
              </Link>

              <div className={styles["navbar-utility-dock"]}>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  aria-label="Toggle menu"
                  className={styles["navbar-utility-btn"]}
                >
                  {mobileMenuOpen ? (
                    <X className="h-4.5 w-4.5" />
                  ) : (
                    <Menu className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className={`${styles["navbar-mobile-drawer"]} reveal-fade`}>
            <div className="container-page space-y-1 py-4">
              {[
                { to: "/", label: "Home", icon: Home },
                { to: "/products", label: "Products", icon: ShoppingBag },
                { to: "/payment", label: "Payment", icon: CreditCard },
                { to: "/about-us", label: "About EnStore", icon: Info },
                { to: "/contact-us", label: "Contact us", icon: Mail },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                      isActive(link.to)
                        ? "bg-(--bg-surface-elevated) text-(--text-primary)"
                        : "text-(--text-secondary) hover:bg-(--bg-surface-elevated)"
                    }`}
                  >
                    <Icon className="h-4 w-4 text-(--text-muted)" />
                    {link.label}
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-(--text-muted)" />
                  </Link>
                );
              })}

              <div className="!mt-4 border-t border-(--border-subtle) pt-4">
                {isAuthenticated ? (
                  <div className="flex gap-2">
                    <Link
                      to="/orders"
                      className="btn btn-outline btn-sm flex-1"
                    >
                      <Package className="h-4 w-4" />
                      My orders
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="btn btn-sm flex-1 border-red-500/30 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white"
                    >
                      <LogOut className="h-4 w-4" />
                      Log out
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Link to="/login" className="btn btn-outline btn-sm flex-1">
                      Log in
                    </Link>
                    <Link to="/register" className="btn btn-primary btn-sm flex-1">
                      Create account
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
