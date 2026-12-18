import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Flame,
  MapPin,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import api from "../../services/api";
import { API_ORIGIN } from "../../config/constants";
import { useTranslation } from "../../hooks/useTranslation";
import ProductCard from "../../components/ProductCard/ProductCard";
import SkeletonCard from "../../components/SkeletonCard/SkeletonCard";
import CircularGallery from "../../components/CircularGallery/CircularGallery";
import "./HomePage.css";
import styles from "./HomePage.module.css";
const _pageRoot = styles.pageRoot;

export default function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const trustItems = [
    { icon: Truck, title: t("home.trust1Title"), text: t("home.trust1Text") },
    { icon: RefreshCw, title: t("home.trust2Title"), text: t("home.trust2Text") },
    { icon: ShieldCheck, title: t("home.trust3Title"), text: t("home.trust3Text") },
    { icon: CreditCard, title: t("home.trust4Title"), text: t("home.trust4Text") },
  ];

  const howItWorksSteps = [
    { step: "01", icon: Search, title: t("home.step1Title"), description: t("home.step1Desc") },
    { step: "02", icon: ShoppingBag, title: t("home.step2Title"), description: t("home.step2Desc") },
    { step: "03", icon: MapPin, title: t("home.step3Title"), description: t("home.step3Desc") },
    { step: "04", icon: PackageCheck, title: t("home.step4Title"), description: t("home.step4Desc") },
  ];

  const storeHighlights = [
    t("home.highlight1"),
    t("home.highlight2"),
    t("home.highlight3"),
    t("home.highlight4"),
  ];
  const [products, setProducts] = useState([]);
  const [landingProducts, setLandingProducts] = useState([]);
  const [galleryProducts, setGalleryProducts] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((c) => c + 1);
  };

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const [prodRes, landingRes, tagRes, galleryRes] = await Promise.all([
          api.get("/products/"),
          api.get("/landing-products/"),
          api.get("/tags/"),
          api.get("/gallery/"),
        ]);
        if (cancelled) return;
        setProducts(prodRes.data);
        setLandingProducts((landingRes.data || []).slice(0, 12));
        setTags(tagRes.data);
        setGalleryProducts(galleryRes.data);
      } catch (err) {
        console.error("Failed to load home page data:", err);
        if (!cancelled) {
          setError(t("home.loadError"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [retryCount, t]);

  // Build gallery items from the pinned /api/gallery/ list
  const galleryItems = galleryProducts
    .filter((p) => p.images && p.images.length > 0)
    .map((p) => {
      let img =
        p.images[0]?.image_url ||
        p.images[0]?.thumbnail_url ||
        p.images[0]?.image ||
        "";
      if (img && img.startsWith("/")) {
        img = `${API_ORIGIN}${img}`;
      }
      const priceFormatted = p.price ? `$${parseFloat(p.price).toFixed(2)}` : "";
      return {
        id: p.id,
        image: img,
        text: p.name,
        price: priceFormatted,
        description: priceFormatted,
        alt: p.name,
      };
    });

  return (
    <div className="home-page">
      {/* ── Hero (framed editorial panel) ──────────────── */}
      <section className="hero-section">
        <div className="hero-panel">
          {/* Ambient light and texture */}
          <div className="hero-glow hero-glow--left" />
          <div className="hero-glow hero-glow--right" />
          <div className="hero-glow hero-glow--bottom" />
          <div className="hero-grid pointer-events-none absolute inset-0" />

          <div className="hero-inner">
            {/* Top row: Copy left, CTA buttons & stats right */}
            <div className="hero-top">
              <div className="hero-copy reveal-up">
                <span className="hero-badge">
                  <Sparkles />
                  {t("home.heroBadge")}
                </span>

                <h1 className="hero-title">
                  {t("home.heroTitle1")}
                  <br />{" "}
                  <span className="hero-accent">{t("home.heroTitleAccent")}</span>
                </h1>

                <p className="hero-lead">
                  {t("home.heroLead")}
                </p>
              </div>

              <div className="hero-cta-panel reveal-up reveal-delay-1">
                <div className="hero-actions">
                  <Link to="/products" className="btn btn-accent hero-btn-primary">
                    {t("home.shopCollection")}
                    <ArrowRight />
                  </Link>
                  <a href="#how-it-works" className="btn hero-btn-secondary">
                    {t("home.howItWorksBtn")}
                  </a>
                </div>

                <div className="hero-stats">
                  <div className="hero-stat">
                    <p className="hero-stat-value">
                      {loading ? "—" : products.length}
                    </p>
                    <p className="hero-stat-label">{t("home.statProducts")}</p>
                  </div>
                  <div className="hero-stat">
                    <p className="hero-stat-value">
                      {loading ? "—" : tags.length}
                    </p>
                    <p className="hero-stat-label">{t("home.statCategories")}</p>
                  </div>
                  <div className="hero-stat">
                    <p className="hero-stat-value">{t("home.statFreeVal")}</p>
                    <p className="hero-stat-label">{t("home.statFreeLabel")}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Circular Gallery inside Hero */}
            <div className="hero-gallery-stage reveal-up reveal-delay-2">
              {loading ? (
                <div className="skeleton h-full w-full rounded-3xl opacity-20" />
              ) : (
                <CircularGallery
                  items={galleryItems.length > 0 ? galleryItems : undefined}
                  bend={0.85}
                  textColor="#faf5ec"
                  borderRadius={0.06}
                  scrollEase={0.06}
                  itemAspect={0.78}
                  itemSize={0.96}
                  gap={0.28}
                  wave={0.2}
                  shadow={0.28}
                  fadeEdges={0.14}
                  autoScroll={1.2}
                  grayscale={false}
                  openOnHover={true}
                  font="bold 17px 'Plus Jakarta Sans', sans-serif"
                  fontUrl=""
                  onItemNavigate={(item) => navigate(`/products/${item.id}`)}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust strip ────────────────────────────────── */}
      <section className="trust-section">
        <div className="trust-card">
          <div className="trust-grid">
            {trustItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="trust-item">
                  <span className="trust-icon">
                    <Icon />
                  </span>
                  <div>
                    <p className="trust-title">{item.title}</p>
                    <p className="trust-text">{item.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Store Description & How EnStore Works ──────── */}
      <section
        id="how-it-works"
        className="home-section home-section--how"
      >
        <div className="section-head">
          <div>
            <span className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" />
              {t("home.howEyebrow")}
            </span>
            <h2 className="section-heading">
              {t("home.howTitle")}
            </h2>
            <p className="section-sub section-sub--wide">
              {t("home.howSub")}
            </p>
          </div>

          <Link to="/about-us" className="link-arrow section-link">
            {t("home.ourStory")}
            <ArrowUpRight />
          </Link>
        </div>

        <div className="how-it-works-grid">
          {/* Left: Store Description Card */}
          <div className="store-about-card">
            <div>
              <span className="store-about-kicker">{t("home.aboutKicker")}</span>
              <h3 className="store-about-title">
                {t("home.aboutTitle")}
              </h3>
              <p className="store-about-body">
                {t("home.aboutBody1")}
              </p>
              <p className="store-about-body">
                {t("home.aboutBody2")}
              </p>

              <ul className="store-highlights">
                {storeHighlights.map((item) => (
                  <li key={item} className="store-highlight-item">
                    <CheckCircle2 />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="store-about-actions">
              <Link to="/products" className="btn btn-primary">
                <span>{t("home.browseCatalogue")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/cart" className="btn btn-outline">
                <span>{t("home.cartAndPayment")}</span>
              </Link>
            </div>
          </div>

          {/* Right: 4-Step How This Website Works */}
          <div className="how-steps-grid">
            {howItWorksSteps.map((item, idx) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className={`how-step-card how-step-card--${idx + 1}`}
                >
                  <span className="how-step-progress" aria-hidden="true" />
                  <div className="how-step-top">
                    <span className="how-step-icon">
                      <Icon />
                    </span>
                    <span className="how-step-num">
                      <span className="how-step-num-fill" aria-hidden="true" />
                      <span className="how-step-dot" aria-hidden="true" />
                      <span className="how-step-label">{t("home.stepLabel", { step: item.step })}</span>
                    </span>
                  </div>
                  <h3 className="how-step-title">{item.title}</h3>
                  <p className="how-step-desc">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Best Sellers ───────────────────────────────── */}
      <section id="best-sellers" className="home-section home-section--featured">
        <div className="section-head">
          <div>
            <span className="eyebrow">
              <Flame className="h-3.5 w-3.5" />
              {t("home.bestEyebrow")}
            </span>
            <h2 className="section-heading">{t("home.bestTitle")}</h2>
            <p className="section-sub">
              {t("home.bestSub")}
            </p>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <Link to="/products" className="link-arrow section-link">
              {t("home.viewAllProducts")}
              <ArrowUpRight />
            </Link>
            {!loading && (
              <p className="product-count">
                {landingProducts.length}{" "}
                {landingProducts.length === 1 ? t("common.piece") : t("common.pieces")}
              </p>
            )}
          </div>
        </div>

        {loading ? (
          <div className="product-grid">
            {[...Array(8)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="empty-state" role="alert">
            <span className="empty-icon">
              <RefreshCw />
            </span>
            <h3 className="empty-title">{t("home.unableTitle")}</h3>
            <p className="empty-text">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="btn btn-primary btn-sm empty-btn"
            >
              {t("common.tryAgain")}
            </button>
          </div>
        ) : landingProducts.length > 0 ? (
          <>
            <div className="product-grid">
              {landingProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            <div className="mt-10 flex justify-center">
              <Link to="/products" className="btn btn-primary group">
                <span>{t("home.viewMoreProducts")}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">
              <ShoppingBag />
            </span>
            <h3 className="empty-title">{t("home.emptyTitle")}</h3>
            <p className="empty-text">
              {t("home.emptyText")}
            </p>
            <Link to="/products" className="btn btn-primary btn-sm empty-btn">
              {t("home.browseEverything")}
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
