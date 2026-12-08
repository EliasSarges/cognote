/**
 * Server-side proxy to cognote-server. The browser only talks to /api/*; this handler
 * adds the API key (server env var, never sent to the client) and forwards the call.
 *
 * Env vars: API_URL (backend origin) and API_KEY (same value as the backend's Auth:ApiKey).
 */

const API_URL = process.env.API_URL ?? "http://localhost:5208";
const API_KEY = process.env.API_KEY ?? "";

/** First path segments the proxy forwards; anything else is a 404 here. */
const ALLOWED_ROOTS = new Set(["notes"]);

/** Plain segments only, so a crafted path cannot escape the backend's routes. */
const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

const problem = (status: number, title: string, detail: string) =>
  Response.json({ status, title, detail }, {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });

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

  // Only what the backend needs: no cookies or other browser headers go upstream.
  const headers = new Headers({ "X-Api-Key": API_KEY });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: "error",
      cache: "no-store",
    });
  } catch (error) {
    // fetch hides the real reason (DNS, TLS, refused, redirect) in `cause`; log both for the host's logs.
    // Only the origin is logged: the path may carry ids and the headers carry the key.
    const cause = error instanceof Error ? error.cause : undefined;
    console.error(`[api proxy] ${request.method} ${target.origin} failed:`, error, cause);
    // The reason (e.g. ENOTFOUND, UND_ERR_CONNECT_TIMEOUT) carries no secrets and saves a trip to the logs.
    return problem(502, "API indisponível", `Não foi possível falar com o servidor (${failureReason(cause ?? error)}).`);
  }

  const responseHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) responseHeaders.set("Content-Type", upstreamType);

  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
};

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
