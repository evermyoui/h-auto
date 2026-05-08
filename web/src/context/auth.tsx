'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@/types';
import api from '@/lib/api';
import { resetSocket } from '@/lib/socket';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('hauto_token');
    const savedUser = localStorage.getItem('hauto_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  function persist(u: User, t: string) {
    localStorage.setItem('hauto_token', t);
    localStorage.setItem('hauto_user', JSON.stringify(u));
    setUser(u);
    setToken(t);
  }

  async function login(email: string, password: string) {
    const { data } = await api.post('/auth/login', { email, password });
    persist(data.user, data.token);
  }

  async function register(name: string, email: string, password: string, phone?: string) {
    const { data } = await api.post('/auth/register', { name, email, password, phone });
    persist(data.user, data.token);
  }

  function logout() {
    localStorage.removeItem('hauto_token');
    localStorage.removeItem('hauto_user');
    setUser(null);
    setToken(null);
    resetSocket();
    window.location.href = '/login';
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
