/**
 * Boutique Theme & Design Tokens Manager
 * Allows switching between themes dynamically with 1 function call.
 */

export const THEMES = {
  LIGHT: "light",
  DARK: "marcelo", // Marcelo Design X Luxury Dark
};

export const getStoredTheme = () => {
  if (typeof window === "undefined") return THEMES.LIGHT;
  const stored = localStorage.getItem("boutique_theme");
  if (stored === "noir") return THEMES.LIGHT; // fallback if previously set to noir
  return stored || THEMES.LIGHT;
};

export const applyTheme = (themeName) => {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", themeName);
  localStorage.setItem("boutique_theme", themeName);

  // Keep the browser chrome in sync with the active theme.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      themeName === THEMES.DARK ? "#0b0908" : "#f7f4ef"
    );
  }

  window.dispatchEvent(new CustomEvent("boutique_theme_change", { detail: themeName }));
};

export const initTheme = () => {
  const current = getStoredTheme();
  applyTheme(current);
};
