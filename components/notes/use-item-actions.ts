"use client";

import { useRouter } from "next/navigation";
import { useNotes } from "@/components/notes/notes-provider";
import { useDialogs } from "@/components/dialogs/dialogs-provider";
import { subtreeIds } from "@/lib/notes/notes-tree";
import type { NoteTreeItem } from "@/lib/api/notes-api";

/** Id of the note open in the editor. Read at call time, so no dynamic hook (and no Suspense) is needed. */
const openNoteId = () => {
  const match = window.location.pathname.match(/^\/content\/(\d+)/);
  return match ? Number(match[1]) : null;
};

/** Tree actions with their confirmation/naming modals, shared by every menu and button. */
export const useItemActions = () => {
  const router = useRouter();
  const { items, createItem, renameItem, deleteNote } = useNotes();
  const dialogs = useDialogs();

  const open = (item: NoteTreeItem) => router.push(`/content/${item.id}`);

  /** Creates a note inside `parentId` (a folder, or null = root) and opens it. */
  const newNote = (parentId: number | null) => createItem(parentId, "note");

  /** Asks for a name; resolves to the new folder's id, or null if cancelled. */
  const newFolder = async (parentId: number | null) => {
    const name = await dialogs.prompt({
      title: "Nova pasta",
      label: "Nome",
      confirmLabel: "Criar",
    });
    return name === null ? null : createItem(parentId, "folder", name);
  };

  const rename = async (item: NoteTreeItem) => {
    const name = await dialogs.prompt({
      title: item.kind === "folder" ? "Renomear pasta" : "Renomear nota",
      label: "Nome",
      defaultValue: item.title,
      confirmLabel: "Salvar",
    });
    if (name !== null) await renameItem(item.id, name);
  };

  const remove = async (item: NoteTreeItem) => {
    const isFolder = item.kind === "folder";
    const confirmed = await dialogs.confirm({
      title: isFolder ? `Apagar a pasta "${item.title}"?` : `Apagar a nota "${item.title}"?`,
      message: isFolder
        ? "Tudo que está dentro dela também será apagado. Não dá para desfazer."
        : "Não dá para desfazer.",
      confirmLabel: "Apagar",
      danger: true,
    });
    if (!confirmed) return;

    const current = openNoteId();
    const openNoteIsGone = current !== null && subtreeIds(items, item.id).has(current);

    await deleteNote(item.id);
    if (openNoteIsGone) router.push("/");
  };

  return { open, newNote, newFolder, rename, remove };
};
