import React, { createContext, useContext, useMemo, useState } from 'react';
import { darkColors, lightColors, ThemeColors } from './colors';
import { ComponentTokens, createComponentTokens } from './components';

interface ThemeContextValue {
  isDark: boolean;
  colors: ThemeColors;
  components: ComponentTokens;
  toggleTheme: () => void;
  setDarkMode: (enabled: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  initialDark?: boolean;
  children: React.ReactNode;
}

export function ThemeProvider({ initialDark = false, children }: ThemeProviderProps) {
  const [isDark, setIsDark] = useState(initialDark);

  const value = useMemo<ThemeContextValue>(() => {
    const colors = isDark ? darkColors : lightColors;
    return {
      isDark,
      colors,
      components: createComponentTokens(colors),
      toggleTheme: () => setIsDark((prev) => !prev),
      setDarkMode: (enabled: boolean) => setIsDark(enabled),
    };
  }, [isDark]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme harus digunakan di dalam ThemeProvider');
  }
  return ctx;
}
