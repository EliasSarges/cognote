"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BlockNoteContext, useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView, lightDefaultTheme, Theme } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import "@blocknote/core/fonts/inter.css";
import { InputBase, Typography } from "@mui/material";
import { palette } from "@/app/palette";
import { isRateLimited } from "@/lib/api/client";
import { notesApi, type Note } from "@/lib/api/notes-api";
import { useNotes } from "@/components/notes/notes-provider";
import { useDebouncedCallback } from "@/lib/hooks/use-debounced-callback";
import { useSaveStatus } from "../save-status";
import { EditorShell, EditorSkeleton } from "../editor-shell";
import { EditorToolbar } from "./editor-toolbar";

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
  const [error, setError] = useState<{ message: string; rateLimited: boolean } | null>(null);
  // A refresh (header button) bumps revision and the note is fetched again.
  const { revision } = useNotes();

  useEffect(() => {
    let cancelled = false;

    notesApi
      .get(noteId)
      .then((loaded) => {
        if (cancelled) return;
        setNote(loaded);
        setError(null);
      })
      .catch(
        (e: Error) => !cancelled && setError({ message: e.message, rateLimited: isRateLimited(e) }),
      );

    return () => {
      cancelled = true;
    };
  }, [noteId, revision]);

  // A 429 on a refresh keeps the note already open; the rate-limit notice explains the pause.
  if (error && !(error.rateLimited && note?.id === noteId))
    return <Typography color="error">Não foi possível abrir a nota: {error.message}</Typography>;

  // Only the first load of a note shows the skeleton; a refresh keeps the editor on screen.
  if (note?.id !== noteId) return <EditorSkeleton />;

  if (note.kind === "folder")
    return (
      <Typography color="text.secondary">Isto é uma pasta; abra uma nota dentro dela.</Typography>
    );

  // key: a different note, or the same note changed elsewhere (seen on refresh), gets a fresh
  // editor with that content. An unchanged note keeps the editor, cursor included.
  return <NoteEditor key={`${note.id}:${note.updatedAt}`} note={note} />;
};

const NoteEditor = ({ note }: { note: Note }) => {
  const { items, setLocalTitle } = useNotes();
  const [title, setTitle] = useState(note.title === UNTITLED ? "" : note.title);
  // Shown in the header; a freshly opened note starts as saved.
  const { setStatus } = useSaveStatus();
  useEffect(() => setStatus("saved"), [note.id, setStatus]);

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
    notesApi
      .rename(note.id, value)
      .then(() => setStatus("saved"))
      .catch(() => setStatus("error"));
  }, SAVE_DELAY_MS);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    setStatus("saving");
    setLocalTitle(note.id, value.trim() || UNTITLED);
    saveTitle(value);
  };

  return (
    <EditorShell
      title={
        <InputBase
          value={title}
          placeholder={UNTITLED}
          // Multiline only so long titles wrap on narrow screens; a title stays one line.
          multiline
          onChange={(e) => handleTitleChange(e.target.value.replace(/\n/g, " "))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              editor.focus();
            }
          }}
          inputProps={{ maxLength: 200 }}
          // Pointer and caret styles shared with the editor body (globals.css).
          className="note-title"
          fullWidth
          sx={{ fontSize: { xs: "1.6rem", md: "2rem" }, fontWeight: "bold", lineHeight: 1.25 }}
        />
      }
    >
      {/* With a custom theme, BlockNote picks light/dark from the OS; the app is light only. */}
      <BlockNoteContext.Provider value={{ colorSchemePreference: "light" }}>
        <BlockNoteView
          editor={editor}
          theme={theme}
          // Replaced below by a toolbar that fits phones.
          formattingToolbar={false}
          onChange={() => {
            setStatus("saving");
            saveContent();
          }}
        >
          <EditorToolbar noteId={note.id} />
        </BlockNoteView>
      </BlockNoteContext.Provider>
    </EditorShell>
  );
};
