import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import api from "../../services/api";
import ProductCard from "../../components/ProductCard/ProductCard";
import ProductImage from "../../components/ProductImage/ProductImage";
import SkeletonCard from "../../components/SkeletonCard/SkeletonCard";
import CircularGallery from "../../components/CircularGallery/CircularGallery";
import { THEMES, getStoredTheme } from "../../styles/tokens";
import "./HomePage.css";
import styles from "./HomePage.module.css";
const _pageRoot = styles.pageRoot;

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: "Fast delivery",
    text: "Doorstep in 1–3 days",
  },
  {
    icon: RefreshCw,
    title: "30-day returns",
    text: "Easy exchanges",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    text: "Protected payments",
  },
  {
    icon: CreditCard,
    title: "Pay your way",
    text: "Card, KHQR or cash",
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [landingProducts, setLandingProducts] = useState([]);
  const [galleryProducts, setGalleryProducts] = useState([]);
  const [heroProducts, setHeroProducts] = useState([]);
  const [activeHeroIdx, setActiveHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [tags, setTags] = useState([]);
  const [selectedTag, setSelectedTag] = useState("all");
  const [loading, setLoading] = useState(true);
  const [currentTheme, setCurrentTheme] = useState(getStoredTheme());

  useEffect(() => {
    const handleThemeChange = (e) => setCurrentTheme(e.detail);
    window.addEventListener("boutique_theme_change", handleThemeChange);
    return () => {
      window.removeEventListener("boutique_theme_change", handleThemeChange);
    };
  }, []);

  const isDark = currentTheme === THEMES.DARK;

  useEffect(() => {
    async function loadData() {
      try {
        const [prodRes, landingRes, tagRes, galleryRes, heroRes] = await Promise.all([
          api.get("/products/"),
          api.get("/landing-products/"),
          api.get("/tags/"),
          api.get("/gallery/"),
          api.get("/hero-products/"),
        ]);
        setProducts(prodRes.data);
        setLandingProducts((landingRes.data || []).slice(0, 12));
        setTags(tagRes.data);
        setGalleryProducts(galleryRes.data);
        setHeroProducts(heroRes.data);
      } catch (err) {
        console.error("Failed to load home page data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Pinned products for the hero card deck (up to 4 cards), with automatic fallback
  const heroDisplayItems =
    heroProducts && heroProducts.length > 0
      ? heroProducts.slice(0, 4)
      : products
          .filter((p) => p.images?.length > 0)
          .slice(0, 4)
          .map((p, idx) => {
            const defaultBadges = [
              "Editor's pick",
              "Trending now",
              "Staff favourite",
              "New arrival",
            ];
            return {
              id: p.id,
              order: idx + 1,
              badge: defaultBadges[idx % defaultBadges.length],
              product: p,
            };
          });

  // Auto-cycle through the hero featured products with smooth animation
  useEffect(() => {
    if (heroPaused || heroDisplayItems.length <= 1) return;
    const timer = setInterval(() => {
      setActiveHeroIdx((prev) => (prev + 1) % heroDisplayItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [heroPaused, heroDisplayItems.length]);

  const filteredProducts = (
    selectedTag === "all"
      ? landingProducts
      : landingProducts.filter((p) => p.tags?.some((t) => t.slug === selectedTag))
  ).slice(0, 12);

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
        img = `http://127.0.0.1:8000${img}`;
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
            {/* Copy */}
            <div className="hero-copy reveal-up">
              <span className="hero-badge">
                <Sparkles />
                New season · curated essentials
              </span>

              <h1 className="hero-title">
                Beautiful goods
                <br /> for{" "}
                <span className="hero-accent">everyday living.</span>
              </h1>

              <p className="hero-lead">
                A considered collection of books, technology, fashion and home.
                Live stock, an effortless cart and secure checkout — all in one
                calm place.
              </p>

              <div className="hero-actions">
                <Link to="/products" className="btn btn-accent hero-btn-primary">
                  Shop the collection
                  <ArrowRight />
                </Link>
                <a href="#gallery" className="btn hero-btn-secondary">
                  Explore gallery
                </a>
              </div>

              <div className="hero-stats">
                <div className="hero-stat">
                  <p className="hero-stat-value">
                    {loading ? "—" : products.length}
                  </p>
                  <p className="hero-stat-label">Curated products</p>
                </div>
                <div className="hero-stat">
                  <p className="hero-stat-value">
                    {loading ? "—" : tags.length}
                  </p>
                  <p className="hero-stat-label">Categories</p>
                </div>
                <div className="hero-stat">
                  <p className="hero-stat-value">Free</p>
                  <p className="hero-stat-label">Delivery over $50</p>
                </div>
              </div>

              {/* Compact product strip for smaller screens */}
              {products.length > 0 && (
                <div className="hero-mini">
                  <div className="hero-avatars">
                    {products
                      .filter((p) => p.images?.length > 0)
                      .slice(0, 3)
                      .map((p) => (
                        <span key={p.id} className="hero-avatar">
                          <ProductImage
                            product={p}
                            alt={p.name}
                            placeholderLabel=""
                          />
                        </span>
                      ))}
                  </div>
                  <p className="hero-mini-note">
                    A considered edit of{" "}
                    <span className="hero-mini-count">
                      {products.length} pieces
                    </span>
                    , chosen with care.
                  </p>
                </div>
              )}
            </div>

            {/* Featured product composition with animated 3D 4-card deck */}
            <div
              className="hero-art reveal-up reveal-delay-2"
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
              onFocus={() => setHeroPaused(true)}
              onBlur={() => setHeroPaused(false)}
            >
              <div className="hero-art-ring" />
              <div className="hero-art-ring hero-art-ring--inner" />

              {/* 3D Playing Card Fan (4 Animated Products from Backend) */}
              <div className="hero-deck hero-deck--fanned">
                {heroDisplayItems.slice(0, 4).map((item, idx, arr) => {
                  const offset = (idx - activeHeroIdx + arr.length) % arr.length;
                  const isActive = idx === activeHeroIdx;
                  const prod = item.product;
                  if (!prod) return null;
                  return (
                    <div
                      key={item.id || prod.id || idx}
                      className={`hero-deck-card hero-deck-card--offset-${offset} ${
                        isActive
                          ? "hero-deck-card--active"
                          : "hero-deck-card--idle"
                      }`}
                      onClick={() => {
                        if (isActive) {
                          navigate(`/products/${prod.id}`);
                        } else {
                          setActiveHeroIdx(idx);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (isActive) navigate(`/products/${prod.id}`);
                          else setActiveHeroIdx(idx);
                        }
                      }}
                      title={
                        isActive
                          ? `View details: ${prod.name}`
                          : `Select ${prod.name}`
                      }
                    >
                      <div className="hero-deck-card-inner">
                        <div className="hero-product-media">
                          <ProductImage
                            product={prod}
                            alt={prod.name || "Featured product"}
                            loading="eager"
                            className="hero-product-img"
                            placeholderLabel="The edit"
                            placeholderClassName="hero-product-placeholder"
                          />
                        </div>

                        <div className="hero-product-info">
                          <div>
                            <p className="hero-product-name">
                              {prod.name || "Thoughtfully chosen goods"}
                            </p>
                            <p className="hero-product-rating">
                              <Star />
                              Loved by our community
                            </p>
                          </div>
                          {prod.price && (
                            <span className="hero-product-price">
                              ${parseFloat(prod.price).toFixed(0)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust strip ────────────────────────────────── */}
      <section className="trust-section">
        <div className="trust-card">
          <div className="trust-grid">
            {TRUST_ITEMS.map((item) => {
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

      {/* ── Products Showcase Gallery (replaces Shop by category) ── */}
      <section
        id="gallery"
        className="home-section home-section--gallery"
      >
        <div className="section-head">
          <div>
            <span className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" />
              Interactive Showcase
            </span>
            <h2 className="section-heading">Explore the Collection</h2>
            <p className="section-sub section-sub--wide">
              Hover over any product to inspect details — click to view product.
            </p>
          </div>

          <Link to="/products" className="link-arrow section-link">
            All products
            <ArrowUpRight />
          </Link>
        </div>

        <div className="circular-gallery-wrapper">
          {loading ? (
            <div className="skeleton h-full w-full rounded-3xl" />
          ) : (
            <CircularGallery
              items={galleryItems.length > 0 ? galleryItems : undefined}
              bend={1}
              textColor={isDark ? "#faf5ec" : "#1b1814"}
              borderRadius={0.06}
              scrollEase={0.06}
              itemAspect={0.78}
              itemSize={0.88}
              gap={0.34}
              wave={0.25}
              shadow={0.22}
              fadeEdges={0.15}
              autoScroll={1.2}
              grayscale={false}
              openOnHover={true}
              font="bold 22px 'Plus Jakarta Sans', sans-serif"
              fontUrl=""
              onItemNavigate={(item) => navigate(`/products/${item.id}`)}
            />
          )}
        </div>
      </section>

      {/* ── Featured products ──────────────────────────── */}
      <section id="featured" className="home-section home-section--featured">
        <div className="section-head">
          <div>
            <span className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" />
              The edit
            </span>
            <h2 className="section-heading">Featured products</h2>
            <p className="section-sub">
              Handpicked pieces from the catalogue — from page-turners to
              everyday upgrades.
            </p>
          </div>

          <Link to="/products" className="link-arrow section-link">
            View all products
            <ArrowUpRight />
          </Link>
        </div>

        {/* Category pills */}
        <div className="featured-toolbar">
          <div className="filter-row">
            <button
              type="button"
              onClick={() => setSelectedTag("all")}
              className={`filter-chip${selectedTag === "all" ? " is-active" : ""}`}
            >
              All pieces
            </button>
            {tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setSelectedTag(tag.slug)}
                className={`filter-chip${
                  selectedTag === tag.slug ? " is-active" : ""
                }`}
              >
                {tag.name}
              </button>
            ))}
          </div>

          {!loading && (
            <p className="product-count">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "piece" : "pieces"}
            </p>
          )}
        </div>

        {loading ? (
          <div className="product-grid">
            {[...Array(8)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <>
            <div className="product-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            <div className="mt-10 flex justify-center">
              <Link
                to={
                  selectedTag !== "all"
                    ? `/products?tag=${encodeURIComponent(selectedTag)}`
                    : "/products"
                }
                className="btn btn-primary group"
              >
                <span>View more Product</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">
              <ShoppingBag />
            </span>
            <h3 className="empty-title">Nothing here just yet</h3>
            <p className="empty-text">
              This category is taking a little break. Explore the rest of the
              collection instead.
            </p>
            <button
              type="button"
              onClick={() => setSelectedTag("all")}
              className="btn btn-primary btn-sm empty-btn"
            >
              Browse everything
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
