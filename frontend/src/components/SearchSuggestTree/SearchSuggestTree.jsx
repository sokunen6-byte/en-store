import React, { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, ChevronRight, Folder, Search, Tag } from "lucide-react";
import api from "../../services/api";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./SearchSuggestTree.module.css";

function HighlightText({ text, query }) {
  const q = (query || "").trim();
  if (!q || !text) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = String(text).split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={i} className={styles.highlight}>
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export default function SearchSuggestTree({
  query = "",
  open = false,
  onSelectCategory,
  onSelectProduct,
  onViewAll,
  className = "",
}) {
  const { t } = useTranslation();
  const [data, setData] = useState({ query: "", tree: [], categories: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [collapsed, setCollapsed] = useState({});

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const trimmed = query.trim();

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/products/suggest/", {
          params: trimmed ? { q: trimmed } : {},
        });
        if (!cancelled) {
          setData(res.data || { query: trimmed, tree: [], categories: [] });
        }
      } catch {
        if (!cancelled) {
          setData({ query: trimmed, tree: [], categories: [] });
          setError(t("search.loadError"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 130);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open, retryCount, t]);

  if (!open) return null;

  const toggleBranch = (slug) => {
    setCollapsed((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  const trimmed = query.trim();
  const hasTree = Array.isArray(data.tree) && data.tree.length > 0;
  const hasCategories = Array.isArray(data.categories) && data.categories.length > 0;

  return (
    <div className={`${styles.treePanel} ${className}`}>
      {loading && !hasTree ? (
        <div className={styles.statusRow}>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-(--border-strong) border-t-(--accent-highlight)" />
          <span>{t("search.searching")}</span>
        </div>
      ) : error ? (
        <div role="alert" className={styles.emptyState}>
          <span>{error}</span>{" "}
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="ml-1 font-bold text-(--accent-highlight) hover:underline"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      ) : !hasTree && !hasCategories ? (
        <div className={styles.emptyState}>
          {trimmed
            ? t("search.noMatch", { query: trimmed })
            : t("search.noSuggestions")}
        </div>
      ) : (
        <div className={styles.treeBody}>
          {/* Quick category chips */}
          {hasCategories && (
            <div className={styles.categoriesWrap}>
              <div className={styles.sectionLabel}>
                <Tag className="h-3 w-3 text-(--accent-highlight)" />
                <span>{t("search.categories")}</span>
              </div>
              <div className={styles.chipRow}>
                {data.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory?.(cat)}
                    className={styles.catChip}
                  >
                    <HighlightText text={cat.name} query={trimmed} />
                    <span className={styles.catCount}>{cat.product_count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Category -> Products Tree */}
          {hasTree && (
            <div className={styles.branchesWrap}>
              {data.tree.map((branch) => {
                const cat = branch.category;
                const key = cat?.slug || cat?.name || "other";
                const isCollapsed = Boolean(collapsed[key]);
                return (
                  <div key={key} className={styles.branch}>
                    <div className={styles.branchHeader}>
                      <button
                        type="button"
                        onClick={() => toggleBranch(key)}
                        aria-label={isCollapsed ? "Expand category" : "Collapse category"}
                        className={styles.collapseBtn}
                      >
                        {isCollapsed ? (
                          <ChevronRight className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectCategory?.(cat)}
                        className={styles.branchTitleBtn}
                      >
                        <Folder className="h-3.5 w-3.5 shrink-0 text-(--accent-highlight)" />
                        <span className="truncate font-bold text-(--text-primary)">
                          <HighlightText text={cat?.name || "Other"} query={trimmed} />
                        </span>
                        <span className={styles.branchCount}>
                          {branch.products.length}
                        </span>
                      </button>
                    </div>

                    {!isCollapsed && (
                      <div className={styles.leafList}>
                        {branch.products.map((prod) => (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => onSelectProduct?.(prod)}
                            className={`group ${styles.leafItem}`}
                          >
                            {prod.thumbnail_url ? (
                              <img
                                src={prod.thumbnail_url}
                                alt=""
                                className={styles.leafThumb}
                              />
                            ) : (
                              <span className={styles.leafThumbFallback}>
                                <Search className="h-3.5 w-3.5" />
                              </span>
                            )}

                            <span className={styles.leafInfo}>
                              <span className={styles.leafName}>
                                <HighlightText text={prod.name} query={trimmed} />
                              </span>
                              <span className={styles.leafMeta}>
                                <span>${parseFloat(prod.price).toFixed(2)}</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    prod.in_stock
                                      ? "text-(--success)"
                                      : "text-(--danger)"
                                  }
                                >
                                  {prod.in_stock ? t("common.inStock") : t("common.soldOut")}
                                </span>
                              </span>
                            </span>

                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-(--text-muted) opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-(--accent-highlight) group-hover:opacity-100" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {trimmed && onViewAll && (
        <button
          type="button"
          onClick={() => onViewAll(trimmed)}
          className={styles.footerBtn}
        >
          <Search className="h-3.5 w-3.5 text-(--accent-highlight)" />
          <span>
            {t("search.seeAll")} &ldquo;<strong>{trimmed}</strong>&rdquo;
          </span>
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
