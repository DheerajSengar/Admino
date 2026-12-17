import { useWindowDimensions } from 'react-native';
import { breakpoints } from '@/theme/tokens';

export type BreakpointName = 'mobile' | 'tablet' | 'desktop' | 'wide';

export interface ResponsiveState {
  width: number;
  breakpoint: BreakpointName;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

export function useResponsive(): ResponsiveState {
  const { width } = useWindowDimensions();

  let breakpoint: BreakpointName = 'mobile';
  if (width >= breakpoints.wide) {
    breakpoint = 'wide';
  } else if (width >= breakpoints.desktop) {
    breakpoint = 'desktop';
  } else if (width >= breakpoints.tablet) {
    breakpoint = 'tablet';
  }

  return {
    width,
    breakpoint,
    isMobile: width < breakpoints.tablet,
    isTablet: width >= breakpoints.tablet && width < breakpoints.desktop,
    isDesktop: width >= breakpoints.desktop,
  };
}
