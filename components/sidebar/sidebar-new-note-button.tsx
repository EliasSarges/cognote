"use client";

import { useState, type ReactNode } from "react";
import { Button, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import { useItemActions } from "@/components/notes/use-item-actions";

/** "Nova Nota" and "Nova Pasta", both at the workspace root. */
export const SidebarNewNoteButton = () => {
  const actions = useItemActions();
  const [creating, setCreating] = useState(false);

  const create = async (kind: "note" | "folder") => {
    setCreating(true);
    try {
      await (kind === "note" ? actions.newNote(null) : actions.newFolder(null));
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
