import type { Block, PartialBlock } from "@blocknote/core";
import { pauseFor, secondsUntilUnblocked } from "./rate-limit";

/** Same-origin proxy (app/api/[...path]/route.ts); it adds the API key on the server. */
const API_URL = "/api";

/** Only folders hold other items; only notes have content. */
export type NoteKind = "note" | "folder";

export type NoteTreeItem = {
  id: number;
  parentId: number | null;
  kind: NoteKind;
  title: string;
  sort: number;
};

export type Note = {
  id: number;
  parentId: number | null;
  kind: NoteKind;
  title: string;
  updatedAt: string;
  blocks: PartialBlock[];
};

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

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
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
    throw new ApiError(
      problem?.detail ?? problem?.title ?? response.statusText,
      response.status,
    );
  }

  return response.status === 204 ? (undefined as T) : response.json();
};

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const notesApi = {
  list: () => request<NoteTreeItem[]>("/notes"),

  get: (id: number) => request<Note>(`/notes/${id}`),

  /** `parentId` must be a folder, or null for the root. */
  create: (parentId: number | null, kind: NoteKind, title?: string) =>
    request<{ id: number }>("/notes", send("POST", { parentId, kind, title })),

  rename: (id: number, title: string) =>
    request<void>(`/notes/${id}/title`, send("PATCH", { title })),

  /** Sends the whole editor document; the server replaces the note's content. */
  saveContent: (id: number, blocks: Block[]) =>
    request<void>(`/notes/${id}/content`, send("PUT", { blocks })),

  move: (id: number, parentId: number | null, index: number) =>
    request<void>(`/notes/${id}/move`, send("PATCH", { parentId, index })),

  remove: (id: number) => request<void>(`/notes/${id}`, send("DELETE")),
};
