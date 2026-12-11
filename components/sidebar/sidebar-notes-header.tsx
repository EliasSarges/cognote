"use client";

import { useState } from "react";
import {
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import { useItemActions } from "@/components/notes/use-item-actions";

/** "Notas" above the tree, with "+" to create a note or folder at the workspace root. */
export const SidebarNotesHeader = () => {
  const actions = useItemActions();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [creating, setCreating] = useState(false);

  const create = async (kind: "note" | "folder") => {
    setAnchor(null);
    setCreating(true);
    try {
      await (kind === "note" ? actions.newNote(null) : actions.newFolder(null));
    } finally {
      setCreating(false);
    }
  };

  return (
    <Stack direction="row" sx={{ alignItems: "center", pl: 1.5, pr: "7px", minHeight: 28 }}>
      <Typography
        variant="caption"
        sx={{
          color: "text.secondary",
          fontWeight: "bold",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        Notas
      </Typography>

      <Tooltip title="Criar">
        <IconButton
          size="small"
          aria-label="Criar nota ou pasta"
          aria-haspopup="menu"
          disabled={creating}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{ ml: "auto", color: "text.secondary" }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { minWidth: 180 } } }}
      >
        <MenuItem onClick={() => void create("note")}>
          <ListItemIcon>
            <NoteAddOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Nova nota</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => void create("folder")}>
          <ListItemIcon>
            <CreateNewFolderOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Nova pasta</ListItemText>
        </MenuItem>
      </Menu>
    </Stack>
  );
};
