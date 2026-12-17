import { X } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';

export type ModalSize = 'sm' | 'md' | 'lg';

export interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
  closeOnBackdropPress?: boolean;
  testID?: string;
}

const SIZE_MAX_WIDTH: Record<ModalSize, number> = {
  sm: 400,
  md: 540,
  lg: 720,
};

export function Modal({
  visible,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdropPress = true,
  testID,
}: ModalProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights, shadows } = theme;

  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, onClose]);

  if (!visible) {
    return null;
  }

  return (
    <View
      testID={testID}
      accessibilityRole="dialog"
      accessibilityLabel={title}
      style={[styles.backdrop, { backgroundColor: colors.overlay, padding: spacing.lg }]}
    >
      <Pressable
        onPress={closeOnBackdropPress ? onClose : undefined}
        accessibilityLabel="Close modal backdrop"
        style={styles.backdropPressArea}
      />

      <View
        style={[
          styles.dialog,
          shadows.lg,
          {
            maxWidth: SIZE_MAX_WIDTH[size],
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
            borderRadius: radii.xl,
          },
        ]}
      >
        <View
          style={[
            styles.header,
            {
              borderBottomColor: colors.border,
              paddingHorizontal: spacing.xl,
              paddingVertical: spacing.lg,
            },
          ]}
        >
          <View style={styles.headerText}>
            <Text
              style={{
                color: colors.textPrimary,
                fontSize: typography.lg.fontSize,
                lineHeight: typography.lg.lineHeight,
                fontWeight: fontWeights.semibold,
              }}
            >
              {title}
            </Text>
            {description && (
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: typography.sm.fontSize,
                  lineHeight: typography.sm.lineHeight,
                  marginTop: spacing.xxs,
                }}
              >
                {description}
              </Text>
            )}
          </View>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
            testID={testID ? `${testID}-close` : 'modal-close'}
            style={({ hovered }) => [
              styles.closeButton,
              {
                borderRadius: radii.md,
                padding: spacing.xs,
                backgroundColor: hovered ? colors.surfaceMuted : 'transparent',
              },
            ]}
          >
            <X size={18} color={colors.textMuted} />
          </Pressable>
        </View>

        {children && (
          <ScrollView style={styles.body} contentContainerStyle={{ padding: spacing.xl }}>
            {children}
          </ScrollView>
        )}

        {footer && (
          <View
            style={[
              styles.footer,
              {
                borderTopColor: colors.border,
                paddingHorizontal: spacing.xl,
                paddingVertical: spacing.md,
                gap: spacing.sm,
              },
            ]}
          >
            {footer}
          </View>
        )}
      </View>
    </View>
  );
}

export interface ConfirmDialogProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  loading?: boolean;
  testID?: string;
}

export function ConfirmDialog({
  visible,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  testID,
}: ConfirmDialogProps) {
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={title}
      size="sm"
      closeOnBackdropPress={!loading}
      testID={testID}
      footer={
        <>
          <Button variant="outline" size="sm" onPress={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant}
            size="sm"
            onPress={onConfirm}
            loading={loading}
            testID={testID ? `${testID}-confirm` : 'confirm-dialog-confirm'}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <Text
        style={{
          color: theme.colors.textSecondary,
          fontSize: theme.typography.md.fontSize,
          lineHeight: theme.typography.md.lineHeight,
        }}
      >
        {message}
      </Text>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'fixed' as unknown as 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdropPressArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  dialog: {
    width: '100%',
    maxHeight: '90vh' as unknown as number,
    borderWidth: 1,
    overflow: 'hidden',
    zIndex: 101,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  closeButton: {
    cursor: 'pointer',
  },
  body: {
    flexGrow: 0,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
  },
});
