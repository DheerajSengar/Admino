export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  borderFocus: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primaryHover: string;
  primarySubtle: string;
  primaryForeground: string;
  secondary: string;
  secondaryHover: string;
  secondaryForeground: string;
  success: string;
  successSubtle: string;
  successForeground: string;
  warning: string;
  warningSubtle: string;
  warningForeground: string;
  danger: string;
  dangerHover: string;
  dangerSubtle: string;
  dangerForeground: string;
  info: string;
  infoSubtle: string;
  infoForeground: string;
  overlay: string;
}

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
} as const;

export const radii = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const typography = {
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 13, lineHeight: 18 },
  md: { fontSize: 14, lineHeight: 20 },
  lg: { fontSize: 16, lineHeight: 24 },
  xl: { fontSize: 20, lineHeight: 28 },
  '2xl': { fontSize: 24, lineHeight: 32 },
  '3xl': { fontSize: 30, lineHeight: 38 },
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const shadows = {
  sm: {
    shadowColor: '#2B0D14',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  md: {
    shadowColor: '#2B0D14',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  lg: {
    shadowColor: '#2B0D14',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
  },
} as const;

export const breakpoints = {
  mobile: 0,
  tablet: 768,
  desktop: 1024,
  wide: 1280,
} as const;

export const lightColors: ThemeColors = {
  background: '#FDFBFC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F7EEF1',
  border: '#EADCE1',
  borderStrong: '#D4BCC5',
  borderFocus: '#722F37',
  textPrimary: '#1E0E13',
  textSecondary: '#4B2C35',
  textMuted: '#7A5B64',
  textInverse: '#FFFFFF',
  primary: '#722F37',
  primaryHover: '#592128',
  primarySubtle: '#F9ECEF',
  primaryForeground: '#FFFFFF',
  secondary: '#F7EEF1',
  secondaryHover: '#EADCE1',
  secondaryForeground: '#3B1820',
  success: '#15803D',
  successSubtle: '#DCFCE7',
  successForeground: '#14532D',
  warning: '#B45309',
  warningSubtle: '#FEF3C7',
  warningForeground: '#78350F',
  danger: '#C81E3A',
  dangerHover: '#9F1239',
  dangerSubtle: '#FFE4E8',
  dangerForeground: '#FFFFFF',
  info: '#881337',
  infoSubtle: '#FCE7F3',
  infoForeground: '#831843',
  overlay: 'rgba(30, 14, 19, 0.48)',
};

export const darkColors: ThemeColors = {
  background: '#140A0D',
  surface: '#1D1014',
  surfaceElevated: '#28161C',
  surfaceMuted: '#2B181F',
  border: '#3C222B',
  borderStrong: '#573340',
  borderFocus: '#C96A78',
  textPrimary: '#FAF5F6',
  textSecondary: '#E2CFD4',
  textMuted: '#AC9098',
  textInverse: '#140A0D',
  primary: '#B84A5A',
  primaryHover: '#9E3A49',
  primarySubtle: 'rgba(184, 74, 90, 0.18)',
  primaryForeground: '#FFFFFF',
  secondary: '#28161C',
  secondaryHover: '#3C222B',
  secondaryForeground: '#FAF5F6',
  success: '#22C55E',
  successSubtle: 'rgba(34, 197, 94, 0.16)',
  successForeground: '#86EFAC',
  warning: '#F59E0B',
  warningSubtle: 'rgba(245, 158, 11, 0.16)',
  warningForeground: '#FDE68A',
  danger: '#F43F5E',
  dangerHover: '#E11D48',
  dangerSubtle: 'rgba(244, 63, 94, 0.18)',
  dangerForeground: '#FFFFFF',
  info: '#F472B6',
  infoSubtle: 'rgba(244, 114, 182, 0.16)',
  infoForeground: '#FBCFE8',
  overlay: 'rgba(10, 4, 6, 0.74)',
};

export interface ThemeTokens {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  fontWeights: typeof fontWeights;
  shadows: typeof shadows;
  breakpoints: typeof breakpoints;
}

export function createTheme(mode: ThemeMode): ThemeTokens {
  return {
    mode,
    colors: mode === 'dark' ? darkColors : lightColors,
    spacing,
    radii,
    typography,
    fontWeights,
    shadows,
    breakpoints,
  };
}
