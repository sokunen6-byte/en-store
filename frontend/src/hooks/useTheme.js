import { useState, useEffect, useCallback } from "react";
import { getStoredTheme, applyTheme, THEMES } from "../styles/tokens";

/**
 * Custom hook for reading and toggling the application theme
 */
export default function useTheme() {
  const [theme, setThemeState] = useState(() => getStoredTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next = current === THEMES.LIGHT ? THEMES.MARCELO : THEMES.LIGHT;
      applyTheme(next);
      return next;
    });
  }, []);

  const setTheme = useCallback((newTheme) => {
    applyTheme(newTheme);
    setThemeState(newTheme);
  }, []);

  return {
    theme,
    isDark: theme === THEMES.MARCELO,
    setTheme,
    toggleTheme,
    themes: THEMES,
  };
}
