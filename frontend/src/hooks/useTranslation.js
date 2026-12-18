import { useCallback } from "react";
import translations from "../locales";
import { useLanguageStore } from "../store/languageStore";

function resolvePath(obj, key) {
  if (!obj || !key) return undefined;
  return key.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function interpolate(str, vars) {
  if (typeof str !== "string" || !vars) return str;
  return str.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ""));
}

export function translate(lang, key, vars) {
  const dict = translations[lang] || translations.km;
  const raw = resolvePath(dict, key) ?? resolvePath(translations.en, key) ?? key;
  return interpolate(raw, vars);
}

export function useTranslation() {
  const lang = useLanguageStore((s) => s.lang);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const toggleLanguage = useLanguageStore((s) => s.toggleLanguage);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  return {
    t,
    lang,
    isKm: lang === "km",
    setLanguage,
    toggleLanguage,
  };
}
