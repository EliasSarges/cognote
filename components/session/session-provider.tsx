"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { authApi, type SessionUser } from "@/lib/api/auth-api";
import { LOGIN_PATH } from "@/lib/auth/login-redirect";

type SessionContextValue = {
  /** Null while loading (and if loading failed); the page goes to the login on a 401. */
  user: SessionUser | null;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/** The signed-in user, for the greeting and the user card, and the way out. */
export const SessionProvider = ({ children }: PropsWithChildren) => {
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    // A 401 is handled by the API client, which goes to the login; other errors only lose the name.
    authApi
      .me()
      .then(setUser)
      .catch(() => {});
  }, []);

  const signOut = useCallback(async () => {
    // Even if the call fails, the login page is the right place to be.
    await authApi.logout().catch(() => {});
    // A full load, so nothing of this user stays in memory.
    window.location.assign(LOGIN_PATH);
  }, []);

  const value = useMemo(() => ({ user, signOut }), [user, signOut]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSession = () => {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider.");
  return context;
};
