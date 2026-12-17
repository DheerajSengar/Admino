import { useContext } from 'react';
import { ThemeContext, type ThemeContextValue } from '@/components/theme/ThemeProvider';
import { createTheme } from '@/theme/tokens';

const fallbackValue: ThemeContextValue = {
  mode: 'light',
  theme: createTheme('light'),
  setTheme: () => {},
  toggleTheme: () => {},
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  return ctx ?? fallbackValue;
}
