"use client";

import type { MouseEvent, SyntheticEvent } from "react";
import { Divider, ListItemIcon, ListItemText, Menu, MenuItem } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { useItemActions } from "@/components/notes/use-item-actions";
import type { NoteTreeItem } from "@/lib/api/notes-api";

type ItemMenuProps = {
  /** The item the menu acts on; null = the workspace root (empty area of the sidebar). */
  item: NoteTreeItem | null;
  open: boolean;
  onClose: () => void;
  /** "⋯" button: anchored to an element. */
  anchorEl?: HTMLElement | null;
  /** Right click: anchored to the pointer. */
  anchorPosition?: { top: number; left: number };
  /** Called after a folder is created inside `item`, so the tree can expand it. */
  onFolderFilled?: (folderId: number) => void;
};

/**
 * Actions for a tree item, shared by the "⋯" button and the right-click menu.
 * The menu renders in a portal, but React events still bubble to the tree row,
 * so they are stopped here to avoid toggling, selecting or dragging the row.
 */
export const ItemMenu = ({
  item,
  open,
  onClose,
  anchorEl,
  anchorPosition,
  onFolderFilled,
}: ItemMenuProps) => {
  const actions = useItemActions();
  const stop = (e: SyntheticEvent) => e.stopPropagation();

  const run = (action: () => Promise<unknown> | void) => (e: MouseEvent) => {
    stop(e);
    onClose();
    void action();
  };

  const parentId = item?.id ?? null;

  const newNote = run(async () => {
    if (parentId !== null) onFolderFilled?.(parentId);
    await actions.newNote(parentId);
  });

  const newFolder = run(async () => {
    const id = await actions.newFolder(parentId);
    if (id !== null && parentId !== null) onFolderFilled?.(parentId);
  });

  const entries =
    item === null || item.kind === "folder"
      ? [
          <MenuItem key="note" onClick={newNote}>
            <ListItemIcon>
              <NoteAddOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{item ? "Nova nota aqui" : "Nova nota"}</ListItemText>
          </MenuItem>,
          <MenuItem key="folder" onClick={newFolder}>
            <ListItemIcon>
              <CreateNewFolderOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{item ? "Nova pasta aqui" : "Nova pasta"}</ListItemText>
          </MenuItem>,
        ]
      : [
          <MenuItem key="open" onClick={run(() => actions.open(item))}>
            <ListItemIcon>
              <OpenInNewIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Abrir</ListItemText>
          </MenuItem>,
        ];

  return (
    <Menu
      open={open}
      onClose={onClose}
      anchorEl={anchorEl}
      anchorReference={anchorPosition ? "anchorPosition" : "anchorEl"}
      anchorPosition={anchorPosition}
      onClick={stop}
      onPointerDown={stop}
      onKeyDown={stop}
      // A right click on the backdrop closes the menu instead of opening the browser's.
      onContextMenu={(e) => {
        e.preventDefault();
        stop(e);
        onClose();
      }}
      slotProps={{ list: { dense: true } }}
    >
      {entries}

      {item && <Divider key="divider" />}

      {item && (
        <MenuItem key="rename" onClick={run(() => actions.rename(item))}>
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Renomear</ListItemText>
        </MenuItem>
      )}

      {item && (
        <MenuItem
          key="delete"
          onClick={run(() => actions.remove(item))}
          sx={{ color: "error.main" }}
        >
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>{item.kind === "folder" ? "Apagar pasta" : "Apagar nota"}</ListItemText>
        </MenuItem>
      )}
    </Menu>
  );
};
