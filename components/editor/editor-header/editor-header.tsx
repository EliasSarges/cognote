"use client";

import { useSyncExternalStore } from "react";
import { Box, Breadcrumbs, Button, Skeleton, Stack, Typography } from "@mui/material";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import { useExercisesPanel } from "@/components/exercises/exercises-panel-state";
import { useNotes } from "@/components/notes/notes-provider";
import { useItemActions } from "@/components/notes/use-item-actions";
import { pathTo } from "@/lib/notes/notes-tree";
import { MobileSidebarButton } from "@/components/sidebar/mobile-sidebar";
import { FolderCrumb } from "./folder-crumb";
import { NoteMenu } from "./note-menu";
import { SaveStatusLabel, useSaveStatus } from "../save-status";

const subscribeNothing = () => () => {};

interface EditorHeaderProps {
  /** Missing while the route params resolve (Suspense fallback): the header shows its skeleton. */
  slug?: string;
}

export const EditorHeader = ({ slug }: EditorHeaderProps) => {
  const { items, loading, refresh, refreshing } = useNotes();
  const { status } = useSaveStatus();
  const exercisesPanel = useExercisesPanel();
  const actions = useItemActions();
  const noteId = slug === undefined ? NaN : Number(slug);
  // The server renders before the note list exists; this header can hydrate after it arrived.
  // Building the path only once hydrated keeps both renders identical.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const path = hydrated ? pathTo(items, noteId) : [];
  const note = path.at(-1);
  const folderId = note?.parentId ?? null;

  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        borderBottom: 1,
        borderColor: "divider",
        p: { xs: 1, md: 2 },
        gap: 1,
      }}
    >
      <MobileSidebarButton />

      {/* Same on the server and the first client render (not hydrated), then until the slug and
          the list arrive. */}
      {!hydrated || loading || slug === undefined ? (
        <Skeleton variant="text" width={180} />
      ) : (
        <Breadcrumbs
          sx={{
            minWidth: 0,
            "& .MuiBreadcrumbs-ol": { flexWrap: "nowrap" },
            "& .MuiBreadcrumbs-li": { minWidth: 0 },
            // Phones show only the open note; the folders come back from "sm" up.
            "& .MuiBreadcrumbs-li:not(:last-of-type), & .MuiBreadcrumbs-separator": {
              display: { xs: "none", sm: "flex" },
            },
          }}
        >
          {path.map((item) =>
            // Folders list their contents; the last crumb is the open note itself.
            item.kind === "folder" ? (
              <FolderCrumb key={item.id} folder={item} currentNoteId={noteId} />
            ) : (
              <Typography key={item.id} color="text.primary" noWrap>
                {item.title}
              </Typography>
            ),
          )}
        </Breadcrumbs>
      )}

      <Stack direction="row" sx={{ ml: "auto", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
        {note && <SaveStatusLabel refreshing={refreshing} />}

        {/* The study side of the note: the one action that stays in view. */}
        <Button
          size="small"
          color={exercisesPanel.open ? "primary" : "inherit"}
          variant={exercisesPanel.open ? "outlined" : "text"}
          aria-pressed={exercisesPanel.open}
          aria-label="Exercícios desta nota"
          onClick={exercisesPanel.toggle}
          startIcon={<StyleOutlinedIcon />}
          sx={{
            textTransform: "none",
            borderRadius: 2,
            color: exercisesPanel.open ? undefined : "text.secondary",
            minWidth: 0,
            // Phones: the icon alone.
            px: { xs: 1, sm: 1.25 },
            "& .MuiButton-startIcon": { mr: { xs: 0, sm: 0.75 }, ml: 0 },
          }}
        >
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            Exercícios
          </Box>
        </Button>

        <NoteMenu
          onNewNote={() => actions.newNote(folderId)}
          onRefresh={() => void refresh()}
          refreshDisabled={refreshing || status === "saving"}
          onRemove={note && (() => actions.remove(note))}
        />
      </Stack>
    </Stack>
  );
};
