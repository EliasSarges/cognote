"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BlockNoteContext, useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView, lightDefaultTheme, Theme } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import "@blocknote/core/fonts/inter.css";
import { CircularProgress, InputBase, Stack, Typography } from "@mui/material";
import { palette } from "@/app/palette";
import { notesApi, type Note } from "@/lib/api/notes-api";
import { useNotes } from "@/components/notes/notes-provider";
import { useDebouncedCallback } from "@/lib/hooks/use-debounced-callback";

/** Same default the server uses for a blank title. */
const UNTITLED = "Sem título";
const SAVE_DELAY_MS = 800;

const theme: Theme = {
  ...lightDefaultTheme,
  colors: {
    ...lightDefaultTheme.colors,
    editor: { background: palette.background, text: palette.text },
    menu: { background: palette.paper, text: palette.text },
    tooltip: { background: palette.input, text: palette.text },
    hovered: { background: palette.hover, text: palette.text },
    selected: { background: palette.accent, text: "#FFFFFF" },
    disabled: { background: palette.input, text: palette.textSecondary },
    border: palette.border,
    sideMenu: palette.textSecondary,
  },
};

/** Loads the note from the URL and hands it to the editor. */
export const EditorContent = () => {
  const { slug } = useParams<{ slug: string }>();
  const noteId = Number(slug);
  const [note, setNote] = useState<Note | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    notesApi
      .get(noteId)
      .then((loaded) => {
        if (cancelled) return;
        setNote(loaded);
        setError(null);
      })
      .catch((e: Error) => !cancelled && setError(e.message));

    return () => {
      cancelled = true;
    };
  }, [noteId]);

  if (error)
    return <Typography color="error">Não foi possível abrir a nota: {error}</Typography>;

  if (note?.id !== noteId) return <CircularProgress size={24} />;

  if (note.kind === "folder")
    return <Typography color="text.secondary">Isto é uma pasta; abra uma nota dentro dela.</Typography>;

  // key: a different note gets a fresh editor with its own initial content.
  return <NoteEditor key={note.id} note={note} />;
};

type SaveStatus = "saved" | "saving" | "error";

const NoteEditor = ({ note }: { note: Note }) => {
  const { items, setLocalTitle } = useNotes();
  const [title, setTitle] = useState(note.title === UNTITLED ? "" : note.title);
  const [status, setStatus] = useState<SaveStatus>("saved");

  // Renamed elsewhere (sidebar menu): show the new title. Typing here updates the list to the
  // same value, so it never resets what is being typed. Adjusts state during render, no effect.
  const listTitle = items.find((item) => item.id === note.id)?.title;
  const [syncedTitle, setSyncedTitle] = useState(listTitle);
  if (listTitle !== undefined && listTitle !== syncedTitle) {
    setSyncedTitle(listTitle);
    if (listTitle !== (title.trim() || UNTITLED)) setTitle(listTitle === UNTITLED ? "" : listTitle);
  }

  // BlockNote refuses an empty array; undefined starts with one empty paragraph.
  const editor = useCreateBlockNote({
    initialContent: note.blocks.length ? note.blocks : undefined,
  });

  const saveContent = useDebouncedCallback(() => {
    notesApi
      .saveContent(note.id, editor.document)
      .then(() => setStatus("saved"))
      .catch(() => setStatus("error"));
  }, SAVE_DELAY_MS);

  const saveTitle = useDebouncedCallback((value: string) => {
    notesApi.rename(note.id, value).catch(() => setStatus("error"));
  }, SAVE_DELAY_MS);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    setLocalTitle(note.id, value.trim() || UNTITLED);
    saveTitle(value);
  };

  return (
    <Stack sx={{ gap: 1 }}>
      <Stack direction="row" sx={{ alignItems: "center", px: "54px" }}>
        <InputBase
          value={title}
          placeholder={UNTITLED}
          onChange={(e) => handleTitleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              editor.focus();
            }
          }}
          inputProps={{ maxLength: 200 }}
          sx={{ flexGrow: 1, fontSize: "2rem", fontWeight: "bold" }}
        />

        <Typography variant="caption" color={status === "error" ? "error" : "text.secondary"}>
          {status === "saving" && "Salvando..."}
          {status === "saved" && "Salvo"}
          {status === "error" && "Erro ao salvar"}
        </Typography>
      </Stack>

      {/* With a custom theme, BlockNote picks light/dark from the OS; the app is light only. */}
      <BlockNoteContext.Provider value={{ colorSchemePreference: "light" }}>
        <BlockNoteView
          editor={editor}
          theme={theme}
          onChange={() => {
            setStatus("saving");
            saveContent();
          }}
        />
      </BlockNoteContext.Provider>
    </Stack>
  );
};
