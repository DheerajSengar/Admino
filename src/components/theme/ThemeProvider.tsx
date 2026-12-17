import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createTheme, type ThemeMode, type ThemeTokens } from '@/theme/tokens';

const THEME_STORAGE_KEY = 'adminflow_theme_mode';

export interface ThemeContextValue {
  mode: ThemeMode;
  theme: ThemeTokens;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveInitialTheme(defaultMode?: ThemeMode): ThemeMode {
  if (defaultMode) {
    return defaultMode;
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return 'light';
}

interface ThemeProviderProps {
  children: ReactNode;
  initialMode?: ThemeMode;
}

export function ThemeProvider({ children, initialMode }: ThemeProviderProps) {
  const [mode, setMode] = useState<ThemeMode>(() => resolveInitialTheme(initialMode));

  const setTheme = useCallback((nextMode: ThemeMode) => {
    setMode(nextMode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(mode === 'light' ? 'dark' : 'light');
  }, [mode, setTheme]);

  const theme = useMemo(() => createTheme(mode), [mode]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', mode);
      document.body.style.color = theme.colors.textPrimary;
      document.body.style.backgroundColor = theme.colors.background;
    }
  }, [mode, theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      theme,
      setTheme,
      toggleTheme,
    }),
    [mode, theme, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
