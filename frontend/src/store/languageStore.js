import { create } from "zustand";

const STORAGE_KEY = "enstore_lang";

function getInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "km") {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return "km";
}

function applyHtmlLang(lang) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute("data-lang", lang);
  }
}

const initialLang = getInitialLang();
applyHtmlLang(initialLang);

export const useLanguageStore = create((set, get) => ({
  lang: initialLang,
  setLanguage: (nextLang) => {
    const valid = nextLang === "en" ? "en" : "km";
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch {
      // ignore storage errors
    }
    applyHtmlLang(valid);
    set({ lang: valid });
  },
  toggleLanguage: () => {
    const next = get().lang === "km" ? "en" : "km";
    get().setLanguage(next);
  },
}));
