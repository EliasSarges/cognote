"use client";

import { useState } from "react";
import {
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";

interface NoteMenuProps {
  /** Reloads the list and the open note. Off while saving, so a pending edit is never lost. */
  onRefresh: () => void;
  refreshDisabled: boolean;
  onNewNote: () => void;
  /** Missing until the note is known. */
  onRemove?: () => void;
}

/** "⋯" in the note header: the actions used now and then, out of the way of the title. */
export const NoteMenu = ({ onRefresh, refreshDisabled, onNewNote, onRemove }: NoteMenuProps) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);
  const run = (action: () => void) => () => {
    close();
    action();
  };

  return (
    <>
      <Tooltip title="Mais ações">
        <IconButton
          size="small"
          aria-label="Mais ações"
          aria-haspopup="menu"
          aria-expanded={anchor !== null}
          onClick={(e) => setAnchor(e.currentTarget)}
        >
          <MoreHorizIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { minWidth: 220 } } }}
      >
        <MenuItem onClick={run(onNewNote)}>
          <ListItemIcon>
            <NoteAddOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Nova nota nesta pasta</ListItemText>
        </MenuItem>
        <MenuItem disabled={refreshDisabled} onClick={run(onRefresh)}>
          <ListItemIcon>
            <RefreshIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Recarregar</ListItemText>
        </MenuItem>

        <Divider />

        <MenuItem
          disabled={!onRemove}
          onClick={onRemove && run(onRemove)}
          sx={{ color: "error.main" }}
        >
          <ListItemIcon sx={{ color: "inherit" }}>
            <DeleteOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Apagar nota</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
};
