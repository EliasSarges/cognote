"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { Breadcrumbs, IconButton, Link, Stack, Tooltip } from "@mui/material";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { useNotes } from "@/components/notes/notes-provider";
import { pathTo } from "@/lib/notes/notes-tree";

interface EditorHeaderProps {
  slug: string;
}

export const EditorHeader = ({ slug }: EditorHeaderProps) => {
  const router = useRouter();
  const { items, createNote, deleteNote } = useNotes();
  const noteId = Number(slug);
  const path = pathTo(items, noteId);

  const handleDelete = async () => {
    if (!window.confirm("Apagar esta nota e todas as subnotas?")) return;

    await deleteNote(noteId);
    router.push("/");
  };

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
        {path.map((note, index) => (
          <Link
            component={NextLink}
            underline="hover"
            href={`/content/${note.id}`}
            key={note.id}
            sx={{
              color: index === path.length - 1 ? "text.primary" : "inherit",
            }}
          >
            {note.title}
          </Link>
        ))}
      </Breadcrumbs>

      <Stack direction="row" sx={{ ml: "auto" }}>
        <Tooltip title="Nova subnota">
          <IconButton size="small" onClick={() => createNote(noteId)}>
            <NoteAddOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>

        <Tooltip title="Apagar nota">
          <IconButton size="small" onClick={handleDelete}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Stack>
  );
};
