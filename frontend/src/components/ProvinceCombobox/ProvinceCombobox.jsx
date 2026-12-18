import React, { useState, useRef, useEffect } from "react";
import { Search, ChevronDown, Check, X, MapPin, Sparkles } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./ProvinceCombobox.module.css";

const CAMBODIA_PROVINCES = [
  { value: "Phnom Penh", label: "Phnom Penh (រាជធានីភ្នំពេញ)", khmer: "ភ្នំពេញ", tag: "Capital" },
  { value: "Siem Reap", label: "Siem Reap (ខេត្តសៀមរាប)", khmer: "សៀមរាប", tag: "Popular" },
  { value: "Battambang", label: "Battambang (ខេត្តបាត់ដំបង)", khmer: "បាត់ដំបង", tag: "Popular" },
  { value: "Preah Sihanouk", label: "Preah Sihanouk (ខេត្តព្រះសីហនុ / កំពង់សោម)", khmer: "ព្រះសីហនុ", tag: "Popular" },
  { value: "Kampot", label: "Kampot (ខេត្តកំពត)", khmer: "កំពត", tag: "Popular" },
  { value: "Kandal", label: "Kandal (ខេត្តកណ្តាល)", khmer: "កណ្តាល", tag: "Popular" },
  { value: "Banteay Meanchey", label: "Banteay Meanchey (ខេត្តបន្ទាយមានជ័យ)", khmer: "បន្ទាយមានជ័យ" },
  { value: "Kampong Cham", label: "Kampong Cham (ខេត្តកំពង់ចាម)", khmer: "កំពង់ចាម" },
  { value: "Kampong Chhnang", label: "Kampong Chhnang (ខេត្តកំពង់ឆ្នាំង)", khmer: "កំពង់ឆ្នាំង" },
  { value: "Kampong Speu", label: "Kampong Speu (ខេត្តកំពង់ស្ពឺ)", khmer: "កំពង់ស្ពឺ" },
  { value: "Kampong Thom", label: "Kampong Thom (ខេត្តកំពង់ធំ)", khmer: "កំពង់ធំ" },
  { value: "Kep", label: "Kep (ខេត្តកែប)", khmer: "កែប" },
  { value: "Koh Kong", label: "Koh Kong (ខេត្តកោះកុង)", khmer: "កោះកុង" },
  { value: "Kratie", label: "Kratie (ខេត្តក្រចេះ)", khmer: "ក្រចេះ" },
  { value: "Mondulkiri", label: "Mondulkiri (ខេត្តមណ្ឌលគិរី)", khmer: "មណ្ឌលគិរី" },
  { value: "Oddar Meanchey", label: "Oddar Meanchey (ខេត្តឧត្តរមានជ័យ)", khmer: "ឧត្តរមានជ័យ" },
  { value: "Pailin", label: "Pailin (ខេត្តប៉ៃលិន)", khmer: "ប៉ៃលិន" },
  { value: "Preah Vihear", label: "Preah Vihear (ខេត្តព្រះវិហារ)", khmer: "ព្រះវិហារ" },
  { value: "Prey Veng", label: "Prey Veng (ខេត្តព្រៃវែង)", khmer: "ព្រៃវែង" },
  { value: "Pursat", label: "Pursat (ខេត្តពោធិ៍សាត់)", khmer: "ពោធិ៍សាត់" },
  { value: "Ratanakiri", label: "Ratanakiri (ខេត្តរតនគិរី)", khmer: "រតនគិរី" },
  { value: "Stung Treng", label: "Stung Treng (ខេត្តស្ទឹងត្រែង)", khmer: "ស្ទឹងត្រែង" },
  { value: "Svay Rieng", label: "Svay Rieng (ខេត្តស្វាយរៀង)", khmer: "ស្វាយរៀង" },
  { value: "Takeo", label: "Takeo (ខេត្តតាកែវ)", khmer: "តាកែវ" },
  { value: "Tboung Khmum", label: "Tboung Khmum (ខេត្តត្បូងឃ្មុំ)", khmer: "ត្បូងឃ្មុំ" },
];

export default function ProvinceCombobox({
  value,
  onChange,
  placeholder,
}) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Match current province
  const currentProvince = CAMBODIA_PROVINCES.find(
    (p) => p.value.toLowerCase() === (value || "").toLowerCase()
  );

  // Filter provinces by English or Khmer
  const filteredProvinces = CAMBODIA_PROVINCES.filter((item) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase().trim();
    return (
      item.value.toLowerCase().includes(term) ||
      item.label.toLowerCase().includes(term) ||
      item.khmer.includes(term)
    );
  });

  // Handle outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleSelect = (item) => {
    onChange(item.value);
    setSearchTerm("");
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange("");
    setSearchTerm("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredProvinces.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredProvinces.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredProvinces[highlightedIndex]) {
        handleSelect(filteredProvinces[highlightedIndex]);
      } else if (searchTerm.trim()) {
        onChange(searchTerm.trim());
        setIsOpen(false);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setSearchTerm("");
    }
  };

  const displayValue = isOpen
    ? searchTerm
    : currentProvince
    ? currentProvince.label
    : value || "";

  return (
    <div ref={containerRef} className={`${styles["province-combobox-container"]} relative`}>
      <div className="relative flex items-center">
        {/* Leading Search Icon */}
        <span className={`${styles["combobox-search-icon"]} pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center`}>
          <Search className="h-4 w-4" />
        </span>

        {/* Search Input */}
        <input
          ref={inputRef}
          type="text"
          value={displayValue}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isOpen) setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onFocus={() => {
            setIsOpen(true);
            setSearchTerm("");
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || t("province.placeholder")}
          className={`delivery-input ${styles["province-combobox-input"]}`}
        />

        {/* Trailing Controls: Clear & Chevron */}
        <div className={`${styles["combobox-trailing-controls"]} absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5`}>
          {(value || searchTerm) && (
            <button
              type="button"
              onClick={handleClear}
              title={t("province.clearSelection")}
              aria-label={t("province.clearSelection")}
              className={`${styles["combobox-clear-btn"]} flex h-6 w-6 items-center justify-center rounded-full text-(--text-muted) transition-colors hover:bg-(--bg-surface-elevated) hover:text-(--text-primary) cursor-pointer`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setIsOpen(!isOpen);
              if (!isOpen) inputRef.current?.focus();
            }}
            title={t("province.toggleSuggestions")}
            aria-label={t("province.toggleSuggestions")}
            className={`${styles["combobox-chevron-btn"]} flex h-7 w-7 items-center justify-center rounded-lg text-(--text-muted) transition-colors hover:bg-(--bg-surface-elevated) hover:text-(--text-primary) cursor-pointer`}
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                isOpen ? "rotate-180 text-(--accent-highlight)" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Suggestion Dropdown Popover */}
      {isOpen && (
        <div className={`${styles["province-combobox-menu"]} absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-(--border-subtle) bg-(--bg-surface) p-2 shadow-2xl animate-in fade-in zoom-in-95 duration-150`}>
          {/* Header count info */}
          <div className="flex items-center justify-between border-b border-(--border-subtle) px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-(--text-muted)">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-(--accent-highlight)" />
              {searchTerm ? t("province.matching") : t("province.all")}
            </span>
            <span className="rounded-full bg-(--bg-surface-elevated) px-2 py-0.5 text-[10px] font-extrabold text-(--text-secondary)">
              {t("province.foundCount", { count: filteredProvinces.length })}
            </span>
          </div>

          <div className="mt-1 space-y-1">
            {filteredProvinces.map((item, index) => {
              const isSelected =
                (value || "").toLowerCase() === item.value.toLowerCase();
              const isHighlighted = highlightedIndex === index;

              return (
                <div
                  key={item.value}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={`${styles["province-combobox-item"]} flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold cursor-pointer transition-all ${
                    isSelected
                      ? "bg-(--accent-highlight)/10 text-(--accent-highlight) font-bold"
                      : isHighlighted
                      ? "bg-(--bg-surface-elevated) text-(--text-primary)"
                      : "text-(--text-secondary) hover:bg-(--bg-surface-elevated)"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        isSelected
                          ? "bg-(--accent-highlight) text-white"
                          : "bg-(--bg-surface-elevated) text-(--text-muted)"
                      }`}
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </span>
                    <div className="truncate">
                      <span className="text-(--text-primary) font-bold text-sm">
                        {item.value}
                      </span>
                      <span className="text-(--text-muted) text-xs ml-2">
                        {item.khmer}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {item.tag && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                          item.tag === "Capital"
                            ? "bg-(--accent-highlight)/15 text-(--accent-highlight)"
                            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {item.tag === "Capital" ? t("province.tagCapital") : t("province.tagPopular")}
                      </span>
                    )}
                    {isSelected && (
                      <Check className="h-4 w-4 text-(--accent-highlight) stroke-[2.5]" />
                    )}
                  </div>
                </div>
              );
            })}

            {filteredProvinces.length === 0 && (
              <div className="p-5 text-center">
                <p className="text-xs text-(--text-muted)">
                  {t("province.noneFoundPrefix")} &ldquo;
                  <strong className="text-(--text-primary)">{searchTerm}</strong>
                  &rdquo;
                </p>
                {searchTerm.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(searchTerm.trim());
                      setIsOpen(false);
                    }}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-(--accent-highlight)/10 px-3 py-1.5 text-xs font-bold text-(--accent-highlight) transition-colors hover:bg-(--accent-highlight)/20 cursor-pointer"
                  >
                    <span>{t("province.useCustom", { term: searchTerm.trim() })}</span>
                    <span>→</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
