import React, { useEffect, useRef, useState, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronRight, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import api from "../../services/api";
import ProductCard from "../../components/ProductCard/ProductCard";
import SkeletonCard from "../../components/SkeletonCard/SkeletonCard";
import SearchSuggestTree from "../../components/SearchSuggestTree/SearchSuggestTree";
import styles from "./ProductsPage.module.css";
const _pageRoot = styles.pageRoot;

export default function ProductsPage() {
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
    } finally {
      setLoading(false);
    }
  }, [selectedTag, search, sort]);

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
    <div className="container-page py-10 transition-colors duration-200">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="transition-colors hover:text-(--accent-highlight)">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-(--text-secondary)">Shop</span>
      </nav>

      {/* Page intro */}
      <div className="relative mt-5 overflow-hidden rounded-[1.75rem] border border-(--border-subtle) bg-(--bg-surface) px-6 py-8 shadow-(--shadow-card) sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-(--accent-soft) blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-(--bg-surface-elevated) blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Browse the catalogue
            </span>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em] text-(--text-primary) sm:text-5xl">
              The collection
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-(--text-muted)">
              Books, technology, fashion and home essentials — thoughtfully
              selected and ready to ship to your door.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-2xl border border-(--border-subtle) bg-(--bg-surface-muted) px-4 py-3 text-center">
              <p className="font-heading text-xl font-semibold leading-none text-(--text-primary)">
                {loading ? "—" : products.length}
              </p>
              <p className="mt-1.5 text-[9px] font-extrabold uppercase tracking-[0.16em] text-(--text-muted)">
                {products.length === 1 ? "Piece" : "Pieces"}
              </p>
            </div>
            <div className="hidden rounded-2xl border border-(--border-subtle) bg-(--bg-surface-muted) px-4 py-3 text-center sm:block">
              <p className="font-heading text-xl font-semibold leading-none text-(--text-primary)">
                {tags.length}
              </p>
              <p className="mt-1.5 text-[9px] font-extrabold uppercase tracking-[0.16em] text-(--text-muted)">
                Categories
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter / Search bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-[1.4rem] border border-(--border-subtle) bg-(--bg-surface) p-3 shadow-(--shadow-card) lg:flex-row lg:items-center">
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
            placeholder="Search by product name or category…"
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
            <option value="all">All categories</option>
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
            <option value="default">Featured first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="btn btn-outline btn-sm col-span-2 h-11 justify-center sm:col-span-1"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Results meta */}
      <div className="mb-5 mt-6 flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-(--text-muted)">
          {loading
            ? "Gathering pieces…"
            : `${products.length} ${products.length === 1 ? "piece" : "pieces"} found`}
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
            No matches found
          </h2>
          <p className="mt-2 max-w-sm text-sm text-(--text-muted)">
            We couldn&apos;t find anything for those filters. Try a different
            search or browse the full collection.
          </p>
          <button onClick={clearFilters} className="btn btn-primary mt-6">
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
