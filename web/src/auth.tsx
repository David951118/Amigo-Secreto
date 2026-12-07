import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError, clearToken, getToken, Session, setToken, User } from './api';

interface AuthState {
  user: User | null;
  /** true mientras se recupera la sesión guardada en el dispositivo */
  loading: boolean;
  setSession: (session: Session) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => !!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api<{ user: User }>('GET', '/auth/me')
      .then((r) => setUser(r.user))
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) clearToken();
      })
      .finally(() => setLoading(false));
  }, []);

  const setSession = useCallback((session: Session) => {
    setToken(session.token);
    setUser(session.user);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, setSession, setUser, logout }),
    [user, loading, setSession, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
