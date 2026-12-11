import { request, send } from "./client";

export type SessionUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
};

export const authApi = {
  /** Sets the session cookie (relayed by the proxy); a wrong email or password is a 401. */
  login: (email: string, password: string) =>
    request<void>("/auth/login", {
      ...send("POST", { email, password }),
      redirectOnUnauthorized: false,
    }),

  logout: () => request<void>("/auth/logout", { ...send("POST"), redirectOnUnauthorized: false }),

  me: () => request<SessionUser>("/auth/me"),
};
