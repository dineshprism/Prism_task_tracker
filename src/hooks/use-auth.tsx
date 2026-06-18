import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { clearToken, getToken, setToken } from "@/lib/auth-storage";
import { getSessionFn } from "@/server/fns";
import type { AppRole } from "@/lib/types";
import type { AuthUser } from "@/server/fns";

interface AuthCtx {
  user: AuthUser | null;
  roles: AppRole[];
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refresh = async () => {
    if (!getToken()) {
      setUser(null);
      setRoles([]);
      setLoading(false);
      return;
    }
    const session = await getSessionFn();
    if (!session) {
      clearToken();
      setUser(null);
      setRoles([]);
    } else {
      setUser(session.user);
      setRoles(session.roles);
    }
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const value: AuthCtx = {
    user,
    roles,
    loading,
    signOut: async () => {
      clearToken();
      setUser(null);
      setRoles([]);
      router.navigate({ to: "/auth", replace: true });
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export { setToken };
