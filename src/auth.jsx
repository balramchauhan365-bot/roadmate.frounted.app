import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, setToken, getToken } from "./api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return getToken() ? JSON.parse(localStorage.getItem("rm_user")) : null; } catch { return null; }
  });

  const save = (u, token) => {
    if (token) setToken(token);
    localStorage.setItem("rm_user", JSON.stringify(u));
    setUser(u);
  };
  const logout = useCallback(() => {
    setToken(null);
    localStorage.removeItem("rm_user");
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener("rm-logout", logout);
    return () => window.removeEventListener("rm-logout", logout);
  }, [logout]);

  const login = async (mobile, password) => {
    const r = await api("/auth/login", { method: "POST", body: { mobile, password } });
    save(r.user, r.token);
    return r.user;
  };
  const register = async (data) => {
    const r = await api("/auth/register", { method: "POST", body: data });
    save(r.user, r.token);
    return r.user;
  };

  return <Ctx.Provider value={{ user, login, register, logout, setUser: (u) => save(u) }}>{children}</Ctx.Provider>;
}
