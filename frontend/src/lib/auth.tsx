import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../api/client";
import type { Role } from "../api/types";
import { decodeJwt } from "./jwt";
import { clearSession, getSession, setSession, type Session } from "./session";

export interface AuthUser {
  userId: string;
  email: string;
  role: Role;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function userFromSession(session: Session): AuthUser | null {
  try {
    const decoded = decodeJwt(session.token);
    if (decoded.exp * 1000 < Date.now()) return null;
    return { userId: decoded.sub, role: decoded.role, email: session.email };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const session = getSession();
    if (session) {
      const restored = userFromSession(session);
      if (restored) setUser(restored);
      else clearSession();
    }
    setIsLoading(false);
  }, []);

  async function login(email: string, password: string) {
    const { access_token } = await api.post<{ access_token: string; token_type: string }>(
      "/auth/login",
      { email, password },
    );
    const session: Session = { token: access_token, email };
    setSession(session);
    setUser(userFromSession(session));
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
