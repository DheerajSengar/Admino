import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { queryClient } from '@/config/queryClient';
import { configureHttpClientAuth } from '@/repositories/httpClient';
import { authApi } from '@/services/apiServices';
import type { AuthTokensPayload } from '@/types/api';
import type { AuthSession } from '@/types/auth';

const REFRESH_TOKEN_STORAGE_KEY = 'adminflow_refresh_token';

function readStoredRefreshToken(): string | null {
  try {
    return window.sessionStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export interface AuthContextValue {
  session: AuthSession;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permissionKey: string) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function toAuthSession(admin: AuthTokensPayload['admin']): AuthSession {
  return {
    status: 'authenticated',
    adminId: admin.adminId,
    role: admin.roles[0] ?? 'MODERATOR',
    roles: admin.roles,
    permissions: admin.permissions,
    displayName: admin.fullName,
    email: admin.email,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const initialRefresh = useMemo(() => readStoredRefreshToken(), []);
  const accessTokenRef = useRef<string | null>(null);
  const refreshTokenRef = useRef<string | null>(initialRefresh);
  const [session, setSession] = useState<AuthSession>({
    status: 'unauthenticated',
    role: null,
  });
  const [isLoading, setIsLoading] = useState(Boolean(initialRefresh));

  const clearAuth = useCallback(() => {
    accessTokenRef.current = null;
    refreshTokenRef.current = null;
    try {
      window.sessionStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setSession({ status: 'unauthenticated', role: null });
    queryClient.clear();
  }, []);

  const applyTokens = useCallback((payload: AuthTokensPayload) => {
    accessTokenRef.current = payload.accessToken;
    refreshTokenRef.current = payload.refreshToken;
    try {
      window.sessionStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, payload.refreshToken);
    } catch {
      // Ignore storage errors.
    }
    setSession(toAuthSession(payload.admin));
    return payload.accessToken;
  }, []);

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    const token = refreshTokenRef.current;
    if (!token) {
      clearAuth();
      return null;
    }
    try {
      const res = await authApi.refresh(token);
      return applyTokens(res.data);
    } catch {
      clearAuth();
      return null;
    }
  }, [applyTokens, clearAuth]);

  useEffect(() => {
    configureHttpClientAuth(() => accessTokenRef.current, refreshAccessToken);

    if (!refreshTokenRef.current) {
      return;
    }

    void refreshAccessToken().finally(() => setIsLoading(false));
  }, [refreshAccessToken]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      applyTokens(res.data);
    },
    [applyTokens],
  );

  const logout = useCallback(async () => {
    const rt = refreshTokenRef.current ?? undefined;
    try {
      await authApi.logout(rt);
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  const hasPermission = useCallback(
    (permissionKey: string) => {
      return session.permissions?.includes(permissionKey) ?? false;
    },
    [session.permissions],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ session, isLoading, login, logout, hasPermission }),
    [session, isLoading, login, logout, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
