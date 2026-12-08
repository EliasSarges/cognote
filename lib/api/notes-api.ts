import type { Block, PartialBlock } from "@blocknote/core";
import { request, send } from "./client";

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
