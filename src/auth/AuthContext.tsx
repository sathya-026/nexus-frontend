import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth';
import type { AuthUser } from '../types';

// ─── Context shape ────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: Partial<AuthUser> | null;
  loading: boolean;
  setUserState: (user?: Partial<AuthUser> | null) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (orgName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  // Called by InviteAccept after the accept endpoint sets the cookie
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Partial<AuthUser> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handler = () => {
      setUserState()
    };
    window.addEventListener('auth-expired', handler);

    authApi
      .me()
      .then((res) => setUserState(res))
      .catch(() => setUserState())

    return () => {
      window.removeEventListener('auth-expired', handler);
    };
  }, [])

  const setUserState = useCallback((user?: Partial<AuthUser> | null) => {
    setUser(user ?? null);
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authApi.login({ email, password });
    setUser(data);
    setLoading(false);
  };

  const register = async (orgName: string, email: string, password: string) => {
    const data = await authApi.register({ organizationName: orgName, email, password });
    setUser(data);
    setLoading(false);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setLoading(false);
    }
  };

  // Used by InviteAccept to populate user after the accept endpoint sets the cookie
  const refreshUser = async () => {
    const data = await authApi.me();
    setUser(data);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, setUserState, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
