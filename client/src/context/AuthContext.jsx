import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getAuthStatus()
      .then((data) => {
        setAuthenticated(data.authenticated);
        setEmail(data.email || '');
      })
      .catch(() => {
        setAuthenticated(false);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const logout = async () => {
    try {
      await api.logout();
    } catch (_) {
      // ignore
    }
    setAuthenticated(false);
    setEmail('');
  };

  return (
    <AuthContext.Provider value={{ authenticated, email, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
