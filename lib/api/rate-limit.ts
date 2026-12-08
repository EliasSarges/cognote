/**
 * Client-side pause after a 429. Until the server's Retry-After passes, requests fail here without
 * reaching the network, so a runaway loop stops after the first rejection instead of hammering
 * Vercel and the API with requests that would be rejected anyway.
 */

/** Used when a 429 arrives without Retry-After (the server's window is one minute). */
const DEFAULT_RETRY_AFTER_SECONDS = 60;

let blockedUntil = 0;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

/** Epoch ms until which requests are paused; 0 or a past time means not paused. */
export const getBlockedUntil = () => blockedUntil;

/** Store contract for useSyncExternalStore. */
export const subscribeRateLimit = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Seconds left in the pause, or 0 when requests may go out. */
export const secondsUntilUnblocked = (now = Date.now()) =>
  Math.max(0, Math.ceil((blockedUntil - now) / 1000));

/** Retry-After as an epoch ms deadline. */
const parseRetryAfter = (value: string | null, now: number): number => {
  if (!value?.trim()) return now + DEFAULT_RETRY_AFTER_SECONDS * 1000;

  const seconds = Number(value);
  if (Number.isFinite(seconds)) return now + seconds * 1000;

  const date = Date.parse(value);
  return Number.isFinite(date) ? date : now + DEFAULT_RETRY_AFTER_SECONDS * 1000;
};

/** Reads Retry-After (seconds or an HTTP date) and pauses requests until then. */
export const pauseFor = (retryAfter: string | null) => {
  const until = parseRetryAfter(retryAfter, Date.now());

  // Never shorten a pause already in place.
  if (until <= blockedUntil) return;
  blockedUntil = until;
  notify();
};
