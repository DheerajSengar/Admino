import { AlertCircle, CheckCircle2, Info, X, XCircle } from 'lucide-react-native';
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastInput {
  title: string;
  message?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

export interface ToastItem extends ToastInput {
  id: string;
  variant: ToastVariant;
}

export interface ToastContextValue {
  showToast: (toast: ToastInput) => string;
  dismissToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

let toastCounter = 0;

function ToastBanner({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights, shadows } = theme;

  const meta = {
    info: { color: colors.info, bg: colors.surfaceElevated, Icon: Info },
    success: { color: colors.success, bg: colors.surfaceElevated, Icon: CheckCircle2 },
    warning: { color: colors.warning, bg: colors.surfaceElevated, Icon: AlertCircle },
    error: { color: colors.danger, bg: colors.surfaceElevated, Icon: XCircle },
  }[item.variant];

  const Icon = meta.Icon;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.toast,
        shadows.lg,
        {
          backgroundColor: meta.bg,
          borderColor: colors.border,
          borderLeftColor: meta.color,
          borderRadius: radii.md,
          padding: spacing.md,
          gap: spacing.sm,
        },
      ]}
    >
      <Icon size={18} color={meta.color} />
      <View style={styles.toastText}>
        <Text
          style={{
            color: colors.textPrimary,
            fontSize: typography.sm.fontSize,
            lineHeight: typography.sm.lineHeight,
            fontWeight: fontWeights.semibold,
          }}
        >
          {item.title}
        </Text>
        {item.message && (
          <Text
            style={{
              color: colors.textMuted,
              fontSize: typography.xs.fontSize,
              lineHeight: typography.xs.lineHeight,
              marginTop: 2,
            }}
          >
            {item.message}
          </Text>
        )}
      </View>
      <Pressable
        onPress={() => onDismiss(item.id)}
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
        style={styles.dismissBtn}
      >
        <X size={16} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((input: ToastInput) => {
    const id = `toast-${++toastCounter}`;
    const item: ToastItem = {
      ...input,
      id,
      variant: input.variant ?? 'info',
    };
    setToasts((prev) => [...prev, item]);
    return id;
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) => {
      const timeout = t.durationMs ?? 4500;
      if (timeout <= 0) return undefined;
      return window.setTimeout(() => dismissToast(t.id), timeout);
    });
    return () => {
      timers.forEach((timerId) => {
        if (timerId !== undefined) window.clearTimeout(timerId);
      });
    };
  }, [toasts, dismissToast]);

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View accessibilityLiveRegion="polite" style={styles.viewport}>
        {toasts.map((item) => (
          <ToastBanner key={item.id} item={item} onDismiss={dismissToast} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  viewport: {
    position: 'fixed' as unknown as 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 200,
    gap: 8,
    maxWidth: 360,
    width: '90%',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderLeftWidth: 4,
  },
  toastText: {
    flex: 1,
  },
  dismissBtn: {
    cursor: 'pointer',
    padding: 2,
  },
});
