/**
 * Boutique Theme & Design Tokens Manager
 * Allows switching between themes dynamically with 1 function call.
 */

export const THEMES = {
  LIGHT: "light",
  DARK: "marcelo", // Marcelo Design X Luxury Dark
};

const VALID_THEMES = new Set([THEMES.LIGHT, THEMES.DARK]);

export const getStoredTheme = () => {
  if (typeof window === "undefined") return THEMES.LIGHT;
  try {
    const stored = window.localStorage.getItem("boutique_theme");
    if (stored === "noir") return THEMES.LIGHT; // fallback if previously set to noir
    return VALID_THEMES.has(stored) ? stored : THEMES.LIGHT;
  } catch {
    // Storage can be blocked (privacy settings / sandboxed frames).
    return THEMES.LIGHT;
  }
};

export const applyTheme = (themeName) => {
  if (typeof window === "undefined") return;
  const safeTheme = VALID_THEMES.has(themeName) ? themeName : THEMES.LIGHT;
  const root = document.documentElement;
  root.setAttribute("data-theme", safeTheme);
  try {
    window.localStorage.setItem("boutique_theme", safeTheme);
  } catch {
    // Ignore storage write failures; the theme still applies for this session.
  }

  // Keep the browser chrome in sync with the active theme.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      safeTheme === THEMES.DARK ? "#0b0908" : "#f7f4ef"
    );
  }

  window.dispatchEvent(new CustomEvent("boutique_theme_change", { detail: safeTheme }));
};

export const initTheme = () => {
  const current = getStoredTheme();
  applyTheme(current);
};
