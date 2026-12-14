import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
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
import ProductCard from "../../components/ProductCard/ProductCard";
import SkeletonCard from "../../components/SkeletonCard/SkeletonCard";
import CircularGallery from "../../components/CircularGallery/CircularGallery";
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

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    icon: Search,
    title: "Discover & Inspect",
    description:
      "Browse by category, use instant search suggestions, and inspect multi-angle product photos with live stock availability.",
  },
  {
    step: "02",
    icon: ShoppingBag,
    title: "Add to Your Bag",
    description:
      "Adjust quantities anytime in one synced cart. Sign in to save your basket across devices and quick-fill saved addresses.",
  },
  {
    step: "03",
    icon: MapPin,
    title: "Delivery & Payment",
    description:
      "Enter your delivery location and pay your way with ABA' QR (KHQR), Credit/Debit Card, or Cash on Delivery.",
  },
  {
    step: "04",
    icon: PackageCheck,
    title: "Track to Your Door",
    description:
      "Get instant order confirmation and follow live status updates from packing to doorstep delivery in 1–3 days.",
  },
];

const STORE_HIGHLIGHTS = [
  "Live inventory updates",
  "ABA' KHQR, Card & COD",
  "Free delivery over $50",
  "30-day easy returns",
];

export default function HomePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [landingProducts, setLandingProducts] = useState([]);
  const [galleryProducts, setGalleryProducts] = useState([]);
  const [tags, setTags] = useState([]);
  const [selectedTag, setSelectedTag] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [prodRes, landingRes, tagRes, galleryRes] = await Promise.all([
          api.get("/products/"),
          api.get("/landing-products/"),
          api.get("/tags/"),
          api.get("/gallery/"),
        ]);
        setProducts(prodRes.data);
        setLandingProducts((landingRes.data || []).slice(0, 12));
        setTags(tagRes.data);
        setGalleryProducts(galleryRes.data);
      } catch (err) {
        console.error("Failed to load home page data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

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
            {/* Top row: Copy left, CTA buttons & stats right */}
            <div className="hero-top">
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
              </div>

              <div className="hero-cta-panel reveal-up reveal-delay-1">
                <div className="hero-actions">
                  <Link to="/products" className="btn btn-accent hero-btn-primary">
                    Shop the collection
                    <ArrowRight />
                  </Link>
                  <a href="#how-it-works" className="btn hero-btn-secondary">
                    How it works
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

      {/* ── Store Description & How EnStore Works ──────── */}
      <section
        id="how-it-works"
        className="home-section home-section--how"
      >
        <div className="section-head">
          <div>
            <span className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" />
              About EnStore · How it works
            </span>
            <h2 className="section-heading">
              Thoughtful shopping, made effortless.
            </h2>
            <p className="section-sub section-sub--wide">
              Everything you need to know about our curated storefront and how
              to go from browsing to doorstep delivery in minutes.
            </p>
          </div>

          <Link to="/about-us" className="link-arrow section-link">
            Our story
            <ArrowUpRight />
          </Link>
        </div>

        <div className="how-it-works-grid">
          {/* Left: Store Description Card */}
          <div className="store-about-card">
            <div>
              <span className="store-about-kicker">Welcome to EnStore</span>
              <h3 className="store-about-title">
                Curated everyday goods in one calm place.
              </h3>
              <p className="store-about-body">
                EnStore brings together handpicked electronics, books, fashion,
                and home essentials — each listed with real-time stock status,
                clear USD &amp; KHR pricing, and detailed multi-angle product
                views so you always know exactly what you&apos;re ordering.
              </p>
              <p className="store-about-body">
                Whether you&apos;re picking up a single essential or building a
                full basket, your cart stays synced to your account and checks
                out seamlessly with Cambodia-ready payment options and reliable
                nationwide shipping.
              </p>

              <ul className="store-highlights">
                {STORE_HIGHLIGHTS.map((item) => (
                  <li key={item} className="store-highlight-item">
                    <CheckCircle2 />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="store-about-actions">
              <Link to="/products" className="btn btn-primary">
                <span>Browse catalogue</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/cart" className="btn btn-outline">
                <span>Cart &amp; payment</span>
              </Link>
            </div>
          </div>

          {/* Right: 4-Step How This Website Works */}
          <div className="how-steps-grid">
            {HOW_IT_WORKS_STEPS.map((item, idx) => {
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
                      <span className="how-step-label">Step {item.step}</span>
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
                <span>View more Products</span>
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
