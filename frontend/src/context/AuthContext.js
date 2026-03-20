import React, { createContext, useContext, useState, useEffect } from 'react';
import { login as loginApi, register as registerApi } from '../services/api';
const Ctx = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    try { const u = localStorage.getItem('gs_user'); if (u && localStorage.getItem('gs_token')) setUser(JSON.parse(u)); }
    catch {}
    setLoading(false);
  }, []);
  const login = async (email, password) => {
    const { data } = await loginApi(email, password);
    localStorage.setItem('gs_token', data.token);
    localStorage.setItem('gs_user', JSON.stringify(data.user));
    setUser(data.user); return data.user;
  };
  const register = async d => {
    const { data } = await registerApi(d);
    localStorage.setItem('gs_token', data.token);
    localStorage.setItem('gs_user', JSON.stringify(data.worker));
    setUser(data.worker); return data;
  };
  const logout = () => { localStorage.clear(); setUser(null); };
  return <Ctx.Provider value={{ user, login, register, logout, loading }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
