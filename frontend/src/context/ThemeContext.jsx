/* oxlint-disable react/only-export-components */
/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext } from "react";
import useThemeHook from "../hooks/useTheme";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const themeProps = useThemeHook();

  return (
    <ThemeContext.Provider value={themeProps}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useThemeContext must be used within a ThemeProvider");
  }
  return context;
}

export default ThemeContext;
