/** The login page; also the name of the session cookie set by the API. */
export const LOGIN_PATH = "/login";
export const SESSION_COOKIE = "cognote_session";

/** Where to go after signing in: only a path of this app, never another site or the login itself. */
export const safeNextPath = (next: string | null | undefined): string => {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next === LOGIN_PATH || next.startsWith(`${LOGIN_PATH}?`) ? "/" : next;
};

/** The login URL that brings the user back to `path` afterwards. */
export const loginUrl = (path: string) =>
  path === "/" ? LOGIN_PATH : `${LOGIN_PATH}?next=${encodeURIComponent(path)}`;
