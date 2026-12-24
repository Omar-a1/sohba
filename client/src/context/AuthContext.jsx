import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [friendsCount, setFriendsCount] = useState(0);
  const [pendingIncomingCount, setPendingIncomingCount] = useState(0);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const refreshMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setFriendsCount(0);
      setPendingIncomingCount(0);
      setLoading(false);
      return null;
    }

    try {
      const data = await api.me();
      setUser(data.user || null);
      setFriendsCount(typeof data.friendsCount === 'number' ? data.friendsCount : 0);
      setPendingIncomingCount(
        typeof data.pendingIncomingCount === 'number' ? data.pendingIncomingCount : 0
      );
      return data.user || null;
    } catch {
      clearToken();
      setUser(null);
      setFriendsCount(0);
      setPendingIncomingCount(0);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (payload) => {
    const data = await api.login(payload);
    setToken(data.token);
    setUser(data.user || null);
    try {
      const meData = await api.me();
      setUser(meData.user || data.user || null);
      setFriendsCount(
        typeof meData.friendsCount === 'number' ? meData.friendsCount : 0
      );
      setPendingIncomingCount(
        typeof meData.pendingIncomingCount === 'number'
          ? meData.pendingIncomingCount
          : 0
      );
    } catch {
      setFriendsCount(0);
      setPendingIncomingCount(0);
    }
    return data;
  }, []);

  const signup = useCallback(async (payload) => {
    const data = await api.signup(payload);
    setToken(data.token);
    setUser(data.user || null);
    setFriendsCount(0);
    setPendingIncomingCount(0);
    return data;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setFriendsCount(0);
    setPendingIncomingCount(0);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => (prev ? { ...prev, ...nextUser } : nextUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        friendsCount,
        setFriendsCount,
        pendingIncomingCount,
        setPendingIncomingCount,
        loading,
        login,
        signup,
        logout,
        updateUser,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
