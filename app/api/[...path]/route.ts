/**
 * Server-side proxy to cognote-server. The browser only talks to /api/*; this handler
 * adds the API key (server env var, never sent to the client) and forwards the call.
 * The session cookie goes both ways: the API sets it on login, the browser sends it back on
 * every call. To the browser it is a cookie of this site, so it stays httpOnly and same-site.
 *
 * Env vars: API_URL (backend origin) and API_KEY (same value as the backend's Auth:ApiKey).
 */

const API_URL = process.env.API_URL ?? "http://localhost:5208";
const API_KEY = process.env.API_KEY ?? "";

/** First path segments the proxy forwards; anything else is a 404 here. */
const ALLOWED_ROOTS = new Set(["auth", "notes", "exercises", "reviews"]);

/** The only cookie the backend reads; the browser's other cookies for this site stay here. */
const SESSION_COOKIE = /^cognote_session(C\d+)?$/;

/** The session cookie (and its chunks, if it ever grows past one cookie) from the browser's Cookie header. */
const sessionCookies = (header: string | null): string =>
  (header ?? "")
    .split(";")
    .map((c) => c.trim())
    .filter((c) => SESSION_COOKIE.test(c.split("=")[0]))
    .join("; ");

/** Plain segments only, so a crafted path cannot escape the backend's routes. */
const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

/**
 * Longest wait for the backend. Above the backend's own request timeout (10s), so its 504 normally
 * arrives first; this one covers a hung connection or a slow cold start.
 */
const UPSTREAM_TIMEOUT_MS = 20_000;

const problem = (status: number, title: string, detail: string) =>
  Response.json(
    { status, title, detail },
    {
      status,
      headers: { "Content-Type": "application/problem+json" },
    },
  );

/** Short, secret-free description of a failed fetch: the error code when there is one, else the message. */
const failureReason = (error: unknown): string => {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string")
    return error.code;
  return error instanceof Error ? error.message : String(error);
};

const forward = async (
  request: Request,
  { params }: RouteContext<"/api/[...path]">,
): Promise<Response> => {
  const { path } = await params;

  if (!ALLOWED_ROOTS.has(path[0]) || !path.every((s) => SAFE_SEGMENT.test(s)))
    return problem(404, "Não encontrado", "Rota inexistente.");

  const target = new URL(`/${path.join("/")}`, API_URL);
  target.search = new URL(request.url).search;

  // Only what the backend needs: the session cookie, but no other cookies or browser headers.
  const headers = new Headers({ "X-Api-Key": API_KEY });
  const cookie = sessionCookies(request.headers.get("cookie"));
  if (cookie) headers.set("Cookie", cookie);
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  // The browser's address (set by the host), so the backend rate-limits each client on its own.
  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (clientIp) headers.set("X-Forwarded-For", clientIp);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      console.error(
        `[api proxy] ${request.method} ${target.origin} timed out after ${UPSTREAM_TIMEOUT_MS}ms`,
      );
      return problem(504, "Tempo esgotado", "O servidor demorou demais para responder.");
    }

    // fetch hides the real reason (DNS, TLS, refused, redirect) in `cause`; log both for the host's logs.
    // Only the origin is logged: the path may carry ids and the headers carry the key.
    const cause = error instanceof Error ? error.cause : undefined;
    console.error(`[api proxy] ${request.method} ${target.origin} failed:`, error, cause);
    // The reason (e.g. ENOTFOUND, UND_ERR_CONNECT_TIMEOUT) carries no secrets and saves a trip to the logs.
    return problem(
      502,
      "API indisponível",
      `Não foi possível falar com o servidor (${failureReason(cause ?? error)}).`,
    );
  }

  const responseHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) responseHeaders.set("Content-Type", upstreamType);
  // Sent with 429: how many seconds until the client may try again.
  const retryAfter = upstream.headers.get("retry-after");
  if (retryAfter) responseHeaders.set("Retry-After", retryAfter);
  // Login sets the session cookie, logout clears it, and a request may renew it.
  for (const setCookie of upstream.headers.getSetCookie())
    responseHeaders.append("Set-Cookie", setCookie);

  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
};

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
