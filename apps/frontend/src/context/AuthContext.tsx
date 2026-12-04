import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';
import { AUTH_STORAGE_KEY } from '../api/httpClient';
import { StaffUser } from '../types/domain';

interface AuthState {
  accessToken: string | null;
  user: StaffUser | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (username: string, password: string) => Promise<StaffUser>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  updateUser: (user: StaffUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredAuth(): { accessToken: string | null; user: StaffUser | null } {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { accessToken: null, user: null };
    const parsed = JSON.parse(raw) as { accessToken?: string; user?: StaffUser };
    return {
      accessToken: parsed.accessToken ?? null,
      user: parsed.user ?? null,
    };
  } catch {
    return { accessToken: null, user: null };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initial = readStoredAuth();
  const [accessToken, setAccessToken] = useState<string | null>(initial.accessToken);
  const [user, setUser] = useState<StaffUser | null>(initial.user);
  const [loading, setLoading] = useState<boolean>(Boolean(initial.accessToken));

  const persist = useCallback((token: string | null, nextUser: StaffUser | null) => {
    try {
      if (token && nextUser) {
        localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ accessToken: token, user: nextUser }),
        );
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const logout = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    persist(null, null);
  }, [persist]);

  const refreshMe = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }
    try {
      const fresh = await authApi.me();
      setUser(fresh);
      persist(accessToken, fresh);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [accessToken, logout, persist]);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await authApi.login(username, password);
      setAccessToken(res.accessToken);
      setUser(res.user);
      persist(res.accessToken, res.user);
      return res.user;
    },
    [persist],
  );

  const updateUser = useCallback(
    (nextUser: StaffUser) => {
      setUser(nextUser);
      persist(accessToken, nextUser);
    },
    [accessToken, persist],
  );

  return (
    <AuthContext.Provider
      value={{ accessToken, user, loading, login, logout, refreshMe, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
