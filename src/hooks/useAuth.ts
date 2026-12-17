import { useContext } from 'react';
import { AuthContext, type AuthContextValue } from '@/components/auth/AuthProvider';

const fallbackAuth: AuthContextValue = {
  session: { status: 'unauthenticated', role: null },
  isLoading: false,
  login: async () => {},
  logout: async () => {},
  hasPermission: () => false,
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  return ctx ?? fallbackAuth;
}
