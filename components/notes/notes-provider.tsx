"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { useRouter } from "next/navigation";
import { notesApi, type NoteTreeItem } from "@/lib/api/notes-api";
import { moveInList, subtreeIds } from "@/lib/notes/notes-tree";

type NotesContextValue = {
  items: NoteTreeItem[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** Creates a note and opens it. */
  createNote: (parentId: number | null) => Promise<void>;
  /** Updates the sidebar right away; the server call is the caller's job (debounced). */
  setLocalTitle: (id: number, title: string) => void;
  moveNote: (id: number, parentId: number | null, index: number) => Promise<void>;
  deleteNote: (id: number) => Promise<void>;
};

const NotesContext = createContext<NotesContextValue | null>(null);

/** Holds the workspace's note list, shared by the sidebar and the editor. */
export const NotesProvider = ({ children }: PropsWithChildren) => {
  const router = useRouter();
  const [items, setItems] = useState<NoteTreeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setItems(await notesApi.list());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar as notas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial load; reload sets state only after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const createNote = useCallback(
    async (parentId: number | null) => {
      const { id } = await notesApi.create(parentId);
      await reload();
      router.push(`/content/${id}`);
    },
    [reload, router],
  );

  const setLocalTitle = useCallback((id: number, title: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, title } : item)));
  }, []);

  const moveNote = useCallback(
    async (id: number, parentId: number | null, index: number) => {
      // Optimistic: move locally, then confirm with the server; on error, reload the truth.
      setItems((prev) => moveInList(prev, id, parentId, index));
      try {
        await notesApi.move(id, parentId, index);
      } catch {
        await reload();
      }
    },
    [reload],
  );

  const deleteNote = useCallback(async (id: number) => {
    await notesApi.remove(id);
    // Children are deleted by the server too.
    setItems((prev) => {
      const gone = subtreeIds(prev, id);
      return prev.filter((item) => !gone.has(item.id));
    });
  }, []);

  const value = useMemo(
    () => ({ items, loading, error, reload, createNote, setLocalTitle, moveNote, deleteNote }),
    [items, loading, error, reload, createNote, setLocalTitle, moveNote, deleteNote],
  );

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
};

export const useNotes = () => {
  const context = useContext(NotesContext);
  if (!context) throw new Error("useNotes must be used inside <NotesProvider>.");
  return context;
};
