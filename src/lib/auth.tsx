import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api';

export type User = { id: number; email: string; displayName: string; role: 'player' | 'admin' };
export type MyShop = { id: string; name: string; province: string | null; status: 'pending' | 'approved' | 'rejected' };
type Me = { user: User | null; shops: MyShop[] };

type AuthValue = Me & {
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Replace the cached session, e.g. after a claim changes the user's shops. */
  setMe: (me: Me) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me>({ user: null, shops: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Me>('/auth/me')
      .then(setMe)
      .catch(() => undefined) // backend not set up yet: stay signed out
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setMe(await api<Me>('/auth/login', { method: 'POST', body: { email, password } }));
  }, []);
  const register = useCallback(async (email: string, password: string, displayName: string) => {
    setMe(await api<Me>('/auth/register', { method: 'POST', body: { email, password, displayName } }));
  }, []);
  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST', body: {} });
    setMe({ user: null, shops: [] });
  }, []);

  const value = useMemo(() => ({ ...me, loading, login, register, logout, setMe }), [me, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
