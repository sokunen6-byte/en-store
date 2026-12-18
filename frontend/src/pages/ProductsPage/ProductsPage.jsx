import React, { useEffect, useRef, useState, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ChevronRight, RefreshCw, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import api from "../../services/api";
import { useTranslation } from "../../hooks/useTranslation";
import ProductCard from "../../components/ProductCard/ProductCard";
import SkeletonCard from "../../components/SkeletonCard/SkeletonCard";
import SearchSuggestTree from "../../components/SearchSuggestTree/SearchSuggestTree";
import styles from "./ProductsPage.module.css";

export default function ProductsPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const urlTag = searchParams.get("tag") || "all";
  const urlSearch = searchParams.get("search") || "";

  const [products, setProducts] = useState([]);
  const [tags, setTags] = useState([]);
  const [selectedTag, setSelectedTag] = useState(urlTag);
  const [search, setSearch] = useState(urlSearch);
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const searchBoxRef = useRef(null);

  const [prevUrlKey, setPrevUrlKey] = useState(`${urlTag}\u0000${urlSearch}`);
  const nextUrlKey = `${urlTag}\u0000${urlSearch}`;
  if (nextUrlKey !== prevUrlKey) {
    setPrevUrlKey(nextUrlKey);
    setSelectedTag(urlTag);
    setSearch(urlSearch);
  }

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSuggestOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (selectedTag !== "all") params.tag = selectedTag;
      if (search.trim()) params.search = search.trim();
      if (sort === "price_asc") params.sort = "price_asc";
      if (sort === "price_desc") params.sort = "price_desc";

      const res = await api.get("/products/", { params });
      setProducts(res.data);
    } catch (err) {
      console.error("Failed to load products:", err);
      setError(t("products.loadError"));
    } finally {
      setLoading(false);
    }
  }, [selectedTag, search, sort, t]);

  useEffect(() => {
    async function fetchTags() {
      try {
        const res = await api.get("/tags/");
        setTags(res.data);
      } catch (err) {
        console.error("Failed to load tags:", err);
      }
    }
    fetchTags();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const hasFilters = search.trim() !== "" || selectedTag !== "all" || sort !== "default";

  const clearFilters = () => {
    setSearch("");
    setSelectedTag("all");
    setSort("default");
  };

  return (
    <div className={`${styles.pageWrap} container-page py-4 sm:py-5 transition-colors duration-200`}>
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="transition-colors hover:text-(--accent-highlight)">
          {t("common.home")}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-(--text-secondary)">{t("common.shop")}</span>
      </nav>

      {/* Page intro */}
      <div className="relative mt-3 overflow-hidden rounded-[1.35rem] border border-(--border-subtle) bg-(--bg-surface) px-5 py-3.5 shadow-(--shadow-card) sm:px-7 sm:py-4">
        <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-(--accent-soft) blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 right-20 h-36 w-36 rounded-full bg-(--bg-surface-elevated) blur-2xl" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="eyebrow text-[10px]">
              <SlidersHorizontal className="h-3 w-3" />
              {t("products.eyebrow")}
            </span>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-(--text-primary) sm:text-3xl">
              {t("products.title")}
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-(--text-muted) sm:text-[13px]">
              {t("products.subtitle")}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="rounded-xl border border-(--border-subtle) bg-(--bg-surface-muted) px-3.5 py-2 text-center">
              <p className="font-heading text-lg font-semibold leading-none text-(--text-primary)">
                {loading ? "—" : products.length}
              </p>
              <p className="mt-1 text-[8.5px] font-extrabold uppercase tracking-[0.15em] text-(--text-muted)">
                {products.length === 1 ? t("common.piece") : t("common.pieces")}
              </p>
            </div>
            <div className="hidden rounded-xl border border-(--border-subtle) bg-(--bg-surface-muted) px-3.5 py-2 text-center sm:block">
              <p className="font-heading text-lg font-semibold leading-none text-(--text-primary)">
                {tags.length}
              </p>
              <p className="mt-1 text-[8.5px] font-extrabold uppercase tracking-[0.15em] text-(--text-muted)">
                {t("products.categories")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter / Search bar (sticky below Navbar) */}
      <div className={`${styles.searchSticky} sticky top-16 z-35 mt-3.5 -mx-2 px-2 pb-1.5 pt-2.5 sm:top-[4.375rem]`}>
        <div className={`${styles.searchCard} flex flex-col gap-3 rounded-[1.4rem] border border-(--border-subtle) bg-(--bg-surface)/95 p-3 shadow-(--shadow-card) backdrop-blur-md lg:flex-row lg:items-center`}>
        <div ref={searchBoxRef} className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-muted)" />
          <input
            type="text"
            value={search}
            onFocus={() => setSuggestOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSuggestOpen(false);
            }}
            onChange={(e) => {
              setSearch(e.target.value);
              setSuggestOpen(true);
            }}
            placeholder={t("products.searchPlaceholder")}
            className="input-field h-11 pl-10 pr-10"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-(--text-muted) transition-colors hover:bg-(--bg-surface-elevated) hover:text-(--text-primary)"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {suggestOpen && (
            <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-2xl border border-(--border-subtle) shadow-(--shadow-modal)">
              <SearchSuggestTree
                query={search}
                open={suggestOpen}
                onSelectCategory={(cat) => {
                  setSelectedTag(cat?.slug || "all");
                  setSuggestOpen(false);
                }}
                onSelectProduct={(prod) => {
                  setSuggestOpen(false);
                  navigate(`/products/${prod.id}`);
                }}
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <select
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="select-field h-11"
            aria-label="Filter by category"
          >
            <option value="all">{t("products.allCategories")}</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.slug}>
                {tag.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="select-field h-11"
            aria-label="Sort products"
          >
            <option value="default">{t("products.sortFeatured")}</option>
            <option value="price_asc">{t("products.sortPriceAsc")}</option>
            <option value="price_desc">{t("products.sortPriceDesc")}</option>
          </select>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="btn btn-outline btn-sm col-span-2 h-11 justify-center sm:col-span-1"
            >
              <X className="h-3.5 w-3.5" />
              {t("common.reset")}
            </button>
          )}
        </div>
        </div>
      </div>

      {/* Results meta */}
      <div className="mb-4 mt-3.5 flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-(--text-muted)">
          {loading
            ? t("products.gathering")
            : t("products.foundCount", { count: products.length })}
        </p>
        {selectedTag !== "all" && (
          <span className="badge badge-accent normal-case tracking-normal">
            {tags.find((t) => t.slug === selectedTag)?.name || selectedTag}
          </span>
        )}
      </div>

      {/* Products grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="surface-card flex flex-col items-center justify-center rounded-[1.75rem] border-dashed px-6 py-24 text-center"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-(--danger-soft) text-(--danger)">
            <AlertCircle className="h-7 w-7" />
          </span>
          <h2 className="mt-5 text-2xl font-semibold text-(--text-primary)">
            {t("products.unableTitle")}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-(--text-muted)">{error}</p>
          <button
            type="button"
            onClick={fetchProducts}
            className="btn btn-primary mt-6"
          >
            <RefreshCw className="h-4 w-4" />
            {t("common.tryAgain")}
          </button>
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="surface-card flex flex-col items-center justify-center rounded-[1.75rem] border-dashed px-6 py-24 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-(--bg-surface-elevated) text-(--text-muted)">
            <SearchX className="h-7 w-7" />
          </span>
          <h2 className="mt-5 text-2xl font-semibold text-(--text-primary)">
            {t("products.noMatchTitle")}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-(--text-muted)">
            {t("products.noMatchDesc")}
          </p>
          <button onClick={clearFilters} className="btn btn-primary mt-6">
            {t("common.reset")}
          </button>
        </div>
      )}
    </div>
  );
}
