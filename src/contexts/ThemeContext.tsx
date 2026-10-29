import React, { createContext, useContext, useEffect } from "react";

export type Theme = "light";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme?: any) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  setTheme: () => {},
  isDark: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Strictly enforce clean light theme: remove dark class, purge any dark stored preference
    try {
      localStorage.setItem("talentarc_theme", "light");
    } catch {
      // ignore
    }
    const root = document.documentElement;
    root.classList.remove("dark");
    root.classList.add("light");
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme: "light",
        setTheme: () => {},
        isDark: false,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  return context;
}

