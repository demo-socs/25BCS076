import React, { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

function deriveNameFromEmail(email) {
  if (!email) return 'Mover';
  const prefix = email.split('@')[0] || 'Mover';
  return prefix.charAt(0).toUpperCase() + prefix.slice(1);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const login = (credentials) => {
    const email = credentials?.email?.trim().toLowerCase() || '';
    setUser({
      name: credentials?.name?.trim() || deriveNameFromEmail(email),
      email,
      phone: credentials?.phone?.trim() || '',
    });
  };

  const register = (payload) => {
    setUser({
      name: payload?.name?.trim() || 'Mover',
      email: payload?.email?.trim().toLowerCase() || '',
      phone: payload?.phone?.trim() || '',
    });
  };

  const logout = () => {
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}

export default AuthContext;
