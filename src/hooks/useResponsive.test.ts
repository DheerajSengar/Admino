import { renderHook } from '@testing-library/react';
import * as ReactNative from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { useResponsive } from './useResponsive';

describe('useResponsive', () => {
  it('detects mobile, tablet, desktop, and wide breakpoints', () => {
    const spy = vi.spyOn(ReactNative, 'useWindowDimensions');

    spy.mockReturnValue({ width: 375, height: 812, scale: 1, fontScale: 1 });
    const mobile = renderHook(() => useResponsive()).result.current;
    expect(mobile.breakpoint).toBe('mobile');
    expect(mobile.isMobile).toBe(true);
    expect(mobile.isDesktop).toBe(false);

    spy.mockReturnValue({ width: 800, height: 1024, scale: 1, fontScale: 1 });
    const tablet = renderHook(() => useResponsive()).result.current;
    expect(tablet.breakpoint).toBe('tablet');
    expect(tablet.isTablet).toBe(true);

    spy.mockReturnValue({ width: 1100, height: 900, scale: 1, fontScale: 1 });
    const desktop = renderHook(() => useResponsive()).result.current;
    expect(desktop.breakpoint).toBe('desktop');
    expect(desktop.isDesktop).toBe(true);

    spy.mockReturnValue({ width: 1440, height: 900, scale: 1, fontScale: 1 });
    const wide = renderHook(() => useResponsive()).result.current;
    expect(wide.breakpoint).toBe('wide');
    expect(wide.isDesktop).toBe(true);

    spy.mockRestore();
  });
});
