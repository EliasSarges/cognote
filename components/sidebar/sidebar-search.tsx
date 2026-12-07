"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Box, IconButton, TextField } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import { useNotes } from "@/components/notes/notes-provider";
import { childrenOf, normalizeForSearch } from "@/lib/notes/notes-tree";
import type { NoteTreeItem } from "@/lib/api/notes-api";

/** First note, in tree order, whose title contains the query. */
const firstMatch = (items: NoteTreeItem[], query: string) => {
  const needle = normalizeForSearch(query.trim());

  const walk = (parentId: number | null): NoteTreeItem | undefined => {
    for (const item of childrenOf(items, parentId)) {
      if (item.kind === "note" && normalizeForSearch(item.title).includes(needle)) return item;
      const found = item.kind === "folder" ? walk(item.id) : undefined;
      if (found) return found;
    }
  };

  return needle ? walk(null) : undefined;
};

/**
 * Filters the sidebar tree by title. Ctrl/⌘+K focuses it from anywhere,
 * Enter opens the first matching note and Esc clears it.
 */
export const SidebarSearch = () => {
  const router = useRouter();
  const { items, search, setSearch } = useNotes();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        // Capture phase: wins over the editor, which also binds Mod+K (links).
        e.preventDefault();
        e.stopPropagation();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, []);

  const clear = () => {
    setSearch("");
    inputRef.current?.blur();
  };

  return (
    <TextField
      size="small"
      placeholder="Buscar Notas"
      value={search}
      inputRef={inputRef}
      onChange={(e) => setSearch(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Escape") clear();

        if (e.key === "Enter") {
          const note = firstMatch(items, search);
          if (note) router.push(`/content/${note.id}`);
        }
      }}
      slotProps={{
        input: {
          startAdornment: <SearchIcon fontSize="small" sx={{ color: "text.secondary", mr: 1 }} />,
          endAdornment: search ? (
            <IconButton size="small" aria-label="Limpar busca" onClick={clear} sx={{ p: 0.25 }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          ) : (
            <SearchShortcut />
          ),
        },
      }}
    />
  );
};

const SearchShortcut = () => (
  <Box
    sx={{
      fontSize: "0.7rem",
      color: "text.secondary",
      textWrap: "nowrap",
      bgcolor: "divider",
      borderRadius: "0.25rem",
      px: 1,
    }}
  >
    Ctrl + K
  </Box>
);
