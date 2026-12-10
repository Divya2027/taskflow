import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { clearStoredToken, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('taskflow_theme');
    if (saved) return saved;
    const legacy = localStorage.getItem('pineboard_theme');
    if (legacy) {
      localStorage.setItem('taskflow_theme', legacy);
      localStorage.removeItem('pineboard_theme');
      return legacy;
    }
    return 'light';
  });

  // Synchronize HTML class for TaskFlow light/dark theme tokens
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('taskflow_theme', theme);
  }, [theme]);

  const applyUserPreferences = useCallback((userObj) => {
    if (userObj?.preferences?.theme) {
      setTheme(userObj.preferences.theme);
    }
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      applyUserPreferences(data.user);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyUserPreferences]);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('taskflow:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('taskflow:unauthorized', handleUnauthorized);
  }, []);

  const login = async ({ email, password, rememberMe = true }) => {
    const { data } = await api.post('/auth/login', { email, password, rememberMe });
    setStoredToken(data.token, rememberMe);
    setUser(data.user);
    applyUserPreferences(data.user);
    return data.user;
  };

  const register = async ({ fullName, email, password, role }) => {
    const { data } = await api.post('/auth/register', { fullName, email, password, role });
    setStoredToken(data.token, true);
    setUser(data.user);
    applyUserPreferences(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore network errors during logout cleanup
    } finally {
      clearStoredToken();
      setUser(null);
    }
  };

  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (user) {
      try {
        const { data } = await api.put('/users/settings', { theme: nextTheme });
        setUser(data.user);
      } catch {
        // Keep local theme applied even if offline
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        theme,
        setTheme,
        toggleTheme,
        login,
        register,
        logout,
        setUser,
        refreshUser: fetchCurrentUser,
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
