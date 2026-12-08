import { pauseFor, secondsUntilUnblocked } from "./rate-limit";

/** Same-origin proxy (app/api/[...path]/route.ts); it adds the API key on the server. */
const API_URL = "/api";

/** Error returned by the API as ProblemDetails. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

const TOO_MANY_REQUESTS = 429;

/** A 429, from the server or from the client-side pause; the rate-limit notice already explains it. */
export const isRateLimited = (error: unknown) =>
  error instanceof ApiError && error.status === TOO_MANY_REQUESTS;

/** Calls the API through the proxy; a non-2xx response throws an {@link ApiError}. */
export const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  // Paused after a 429: fail here, without a network call, until Retry-After passes.
  const waitSeconds = secondsUntilUnblocked();
  if (waitSeconds > 0)
    throw new ApiError(
      `Muitas requisições. Tente novamente em ${waitSeconds}s.`,
      TOO_MANY_REQUESTS,
    );

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (response.status === TOO_MANY_REQUESTS) pauseFor(response.headers.get("retry-after"));

  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new ApiError(problem?.detail ?? problem?.title ?? response.statusText, response.status);
  }

  return response.status === 204 ? (undefined as T) : response.json();
};

/** Request options with a JSON body. */
export const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});
