import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api/authApi';
import { emergencyService } from '../services/emergencyService';

const TOKEN_KEY = 'rescue_ai_token';
const AUTH_USER_KEY = 'rescue_ai_auth_user';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [authUser, setAuthUser] = useState(() => {
    try {
      const raw = localStorage.getItem(AUTH_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(false);

  const persistSession = useCallback((newToken, userObj) => {
    const prevUserId = authUser?.id || authUser?._id || null;
    const nextUserId = userObj?.id || userObj?._id || null;
    if (prevUserId && nextUserId && prevUserId !== nextUserId) {
      localStorage.removeItem('rescue_ai_active_emergency_id');
    }
    if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken);
      setToken(newToken);
    }
    if (userObj) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userObj));
      setAuthUser(userObj);
      if (userObj.role === 'user' || !userObj.role) {
        const existing = emergencyService.getCurrentUser();
        emergencyService.saveCurrentUser({
          ...existing,
          name: userObj.fullName || userObj.name || existing.name,
          phone: userObj.phoneNumber || userObj.phone || existing.phone,
          email: userObj.email || existing.email,
          country: userObj.country || existing.country,
          state: userObj.state || existing.state,
          city: userObj.city || existing.city,
          area: userObj.areaLocality || userObj.area || existing.area,
        });
      }
      emergencyService.syncWithBackend(true);
    }
  }, [authUser?.id, authUser?._id]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem('rescue_ai_active_emergency_id');
    setToken(null);
    setAuthUser(null);
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setAuthLoading(true);
    authApi
      .getMe()
      .then((res) => {
        if (active && res?.user) {
          persistSession(token, res.user);
        }
      })
      .catch((err) => {
        if (active && err.status === 401) {
          logout();
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const register = async (payload) => {
    const res = await authApi.register(payload);
    persistSession(res.token, res.user);
    return res;
  };

  const login = async (payload) => {
    const res = await authApi.login(payload);
    persistSession(res.token, res.user);
    return res;
  };

  const loginOperator = async (payload) => {
    const res = await authApi.operatorLogin(payload);
    persistSession(res.token, res.operator);
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        authUser,
        isAuthenticated: Boolean(token && authUser),
        role: authUser?.role || null,
        authLoading,
        register,
        login,
        loginOperator,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
