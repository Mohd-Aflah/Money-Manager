import { useState, useCallback } from "react";
import { getCurrentUser, setCurrentUser, clearSession } from "@/lib/api";

export function useAuth() {
  const [user, setUser] = useState(() => getCurrentUser());

  const login = useCallback((userData: any, token: string) => {
    setCurrentUser(userData, token);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    window.location.href = "/login";
  }, []);

  return { user, login, logout, isAuthenticated: !!user };
}
