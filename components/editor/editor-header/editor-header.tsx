"use client";

import NextLink from "next/link";
import { Breadcrumbs, IconButton, Link, Stack, Tooltip, Typography } from "@mui/material";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { useNotes } from "@/components/notes/notes-provider";
import { useItemActions } from "@/components/notes/use-item-actions";
import { pathTo } from "@/lib/notes/notes-tree";

interface EditorHeaderProps {
  slug: string;
}

export const EditorHeader = ({ slug }: EditorHeaderProps) => {
  const { items } = useNotes();
  const actions = useItemActions();
  const noteId = Number(slug);
  const path = pathTo(items, noteId);
  const note = path.at(-1);
  const folderId = note?.parentId ?? null;

  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        borderBottom: 1,
        borderColor: "divider",
        p: 2,
      }}
    >
      <Breadcrumbs>
        {path.map((item, index) =>
          // Folders have no page, so they are plain text.
          item.kind === "folder" ? (
            <Typography key={item.id} color="inherit">
              {item.title}
            </Typography>
          ) : (
            <Link
              component={NextLink}
              underline="hover"
              href={`/content/${item.id}`}
              key={item.id}
              sx={{
                color: index === path.length - 1 ? "text.primary" : "inherit",
              }}
            >
              {item.title}
            </Link>
          ),
        )}
      </Breadcrumbs>

      <Stack direction="row" sx={{ ml: "auto" }}>
        <Tooltip title="Nova nota nesta pasta">
          <IconButton size="small" onClick={() => actions.newNote(folderId)}>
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
