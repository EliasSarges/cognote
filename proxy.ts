import { NextResponse, type NextRequest } from "next/server";
import { loginUrl, SESSION_COOKIE } from "@/lib/auth/login-redirect";

/**
 * Sends visitors without a session cookie to the login before any page renders. Only the cookie's
 * presence is checked here: the API validates it on every call, and an expired one sends the
 * page to the login from the client (lib/api/client.ts).
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(loginUrl(pathname + search), request.url));
}

export const config = {
  matcher: [
    // Pages only: not the login, the API proxy (which answers 401 itself), Next's assets or files
    // with an extension (favicon, images).
    "/((?!login|api/|_next/|.*\\..*).*)",
  ],
};
