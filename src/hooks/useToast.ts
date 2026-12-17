import { useContext } from 'react';
import { ToastContext, type ToastContextValue } from '@/components/theme/ToastProvider';

const fallbackToast: ToastContextValue = {
  showToast: () => '',
  dismissToast: () => {},
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  return ctx ?? fallbackToast;
}
