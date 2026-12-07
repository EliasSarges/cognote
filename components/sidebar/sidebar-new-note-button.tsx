"use client";

import { useState } from "react";
import { Button } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNotes } from "@/components/notes/notes-provider";

export const SidebarNewNoteButton = () => {
  const { createNote } = useNotes();
  const [creating, setCreating] = useState(false);

  const handleClick = async () => {
    setCreating(true);
    try {
      await createNote(null);
    } finally {
      setCreating(false);
    }
  };

  return (
    <Button
      variant="outlined"
      onClick={handleClick}
      disabled={creating}
      sx={{
        borderColor: "divider",
        color: "text.primary",
        mt: 2,
        textTransform: "none",
        borderRadius: "0.5rem",
        borderStyle: "dashed",
        borderWidth: 2,
      }}
      endIcon={<AddIcon />}
    >
      Nova Nota
    </Button>
  );
};
