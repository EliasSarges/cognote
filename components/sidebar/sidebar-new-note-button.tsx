"use client";

import { useState, type ReactNode } from "react";
import { Button, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import { useNotes } from "@/components/notes/notes-provider";

/** "Nova Nota" and "Nova Pasta", both at the workspace root. */
export const SidebarNewNoteButton = () => {
  const { createItem } = useNotes();
  const [creating, setCreating] = useState(false);

  const create = async (kind: "note" | "folder") => {
    let title: string | undefined;
    if (kind === "folder") {
      const name = window.prompt("Nome da pasta:");
      if (name === null) return;
      title = name;
    }

    setCreating(true);
    try {
      await createItem(null, kind, title);
    } finally {
      setCreating(false);
    }
  };

  return (
    <Stack direction="row" sx={{ gap: 1, mt: 2 }}>
      <NewButton disabled={creating} onClick={() => create("note")} icon={<AddIcon />}>
        Nova Nota
      </NewButton>
      <NewButton
        disabled={creating}
        onClick={() => create("folder")}
        icon={<CreateNewFolderOutlinedIcon />}
      >
        Nova Pasta
      </NewButton>
    </Stack>
  );
};

const NewButton = ({
  children,
  icon,
  ...props
}: {
  children: ReactNode;
  icon: ReactNode;
  disabled: boolean;
  onClick: () => void;
}) => (
  <Button
    variant="outlined"
    {...props}
    sx={{
      flex: 1,
      borderColor: "divider",
      color: "text.primary",
      textTransform: "none",
      borderRadius: "0.5rem",
      borderStyle: "dashed",
      borderWidth: 2,
    }}
    endIcon={icon}
  >
    {children}
  </Button>
);
