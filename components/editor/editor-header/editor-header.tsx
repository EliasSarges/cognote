"use client";

import { useSyncExternalStore } from "react";
import {
  Breadcrumbs,
  CircularProgress,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import { useExercisesPanel } from "@/components/exercises/exercises-panel-state";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { useNotes } from "@/components/notes/notes-provider";
import { useItemActions } from "@/components/notes/use-item-actions";
import { pathTo } from "@/lib/notes/notes-tree";
import { MobileSidebarButton } from "@/components/sidebar/mobile-sidebar";
import { FolderCrumb } from "./folder-crumb";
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

      <Stack direction="row" sx={{ ml: "auto", alignItems: "center", flexShrink: 0 }}>
        {note && <SaveStatusLabel />}

        <Tooltip title={exercisesPanel.open ? "Fechar exercícios" : "Exercícios desta nota"}>
          <IconButton
            size="small"
            aria-pressed={exercisesPanel.open}
            color={exercisesPanel.open ? "primary" : "default"}
            onClick={exercisesPanel.toggle}
          >
            <StyleOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>

        {/* Fetches the list and the open note again (e.g. edited on another device).
            Off while saving, so a pending edit is never replaced by the server copy. */}
        <Tooltip title={status === "saving" ? "Aguarde salvar para recarregar" : "Recarregar"}>
          <span>
            <IconButton
              size="small"
              disabled={refreshing || status === "saving"}
              onClick={() => void refresh()}
            >
              {refreshing ? <CircularProgress size={18} /> : <RefreshIcon fontSize="small" />}
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Nova nota nesta pasta">
          {/* Phones: "Nova Nota" lives in the menu, keeping this row narrow. */}
          <IconButton
            size="small"
            onClick={() => actions.newNote(folderId)}
            sx={{ display: { xs: "none", sm: "inline-flex" } }}
          >
            <NoteAddOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>

        <Tooltip title="Apagar nota">
          <IconButton size="small" disabled={!note} onClick={() => note && actions.remove(note)}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Stack>
  );
};
