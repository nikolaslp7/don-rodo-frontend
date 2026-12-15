import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { api } from '../services/api';

const STORAGE_KEY = 'donrodo_user';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const login = useCallback(async (usuario, password) => {
    const res = await api.login(usuario, password);
    if (res?.success && res.user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.user));
      setUser(res.user);
      return res.user;
    }
    throw new Error(res?.message || 'No se pudo iniciar sesión.');
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.rol?.toLowerCase() === 'administrador' || Number(user?.id_rol) === 1,
      login,
      logout,
    }),
    [user, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
