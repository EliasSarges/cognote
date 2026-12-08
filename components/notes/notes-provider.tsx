"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { useRouter } from "next/navigation";
import { isRateLimited } from "@/lib/api/client";
import { notesApi, type NoteKind, type NoteTreeItem } from "@/lib/api/notes-api";
import { moveInList, subtreeIds } from "@/lib/notes/notes-tree";

type NotesContextValue = {
  items: NoteTreeItem[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** Fetches the list again and bumps `revision`, so the open note is fetched again too. */
  refresh: () => Promise<void>;
  refreshing: boolean;
  /** Changes on every refresh; data loaded elsewhere (the open note) depends on it. */
  revision: number;
  /** Creates a note (and opens it) or a folder inside `parentId` (a folder, or null = root). */
  createItem: (parentId: number | null, kind: NoteKind, title?: string) => Promise<number>;
  /** Updates the sidebar right away; the server call is the caller's job (debounced). */
  setLocalTitle: (id: number, title: string) => void;
  /** Renames and saves right away; used for folders, which have no editor. */
  renameItem: (id: number, title: string) => Promise<void>;
  moveNote: (id: number, parentId: number | null, index: number) => Promise<void>;
  deleteNote: (id: number) => Promise<void>;
  /** Text typed in the sidebar search; filters the tree by title. */
  search: string;
  setSearch: (search: string) => void;
};

const NotesContext = createContext<NotesContextValue | null>(null);

/** Holds the workspace's tree (notes and folders), shared by the sidebar and the editor. */
export const NotesProvider = ({ children }: PropsWithChildren) => {
  const router = useRouter();
  const [items, setItems] = useState<NoteTreeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Set after the first successful load; a later 429 then keeps the list instead of an error.
  const loadedRef = useRef(false);

  const reload = useCallback(async () => {
    try {
      setItems(await notesApi.list());
      loadedRef.current = true;
      setError(null);
    } catch (e) {
      if (loadedRef.current && isRateLimited(e)) return;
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

  const [refreshing, setRefreshing] = useState(false);
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setRevision((r) => r + 1);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [reload]);

  const createItem = useCallback(
    async (parentId: number | null, kind: NoteKind, title?: string) => {
      const { id } = await notesApi.create(parentId, kind, title);
      await reload();
      if (kind === "note") router.push(`/content/${id}`);
      return id;
    },
    [reload, router],
  );

  const setLocalTitle = useCallback((id: number, title: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, title } : item)));
  }, []);

  const renameItem = useCallback(
    async (id: number, title: string) => {
      setLocalTitle(id, title);
      try {
        await notesApi.rename(id, title);
      } finally {
        // The server normalizes the title (trim, "Sem título").
        await reload();
      }
    },
    [reload, setLocalTitle],
  );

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
    // Everything inside a folder is deleted by the server too.
    setItems((prev) => {
      const gone = subtreeIds(prev, id);
      return prev.filter((item) => !gone.has(item.id));
    });
  }, []);

  const value = useMemo(
    () => ({
      items,
      loading,
      error,
      reload,
      refresh,
      refreshing,
      revision,
      createItem,
      setLocalTitle,
      renameItem,
      moveNote,
      deleteNote,
      search,
      setSearch,
    }),
    [
      items,
      loading,
      error,
      reload,
      refresh,
      refreshing,
      revision,
      createItem,
      setLocalTitle,
      renameItem,
      moveNote,
      deleteNote,
      search,
    ],
  );

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
};

export const useNotes = () => {
  const context = useContext(NotesContext);
  if (!context) throw new Error("useNotes must be used inside <NotesProvider>.");
  return context;
};
