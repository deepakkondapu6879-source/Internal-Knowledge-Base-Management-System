import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, tokenStore } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Restore the session from a saved token
  useEffect(() => {
    if (!tokenStore.get()) return;
    api
      .me()
      .then((d) => setUser(d.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    window.addEventListener('kb:unauthorized', logout);
    return () => window.removeEventListener('kb:unauthorized', logout);
  }, [logout]);

  const handleAuth = ({ token, user }) => {
    tokenStore.set(token);
    setUser(user);
    return user;
  };

  const value = {
    user,
    loading,
    login: async (form) => handleAuth(await api.login(form)),
    register: async (form) => handleAuth(await api.register(form)),
    logout,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
