"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  MenuList,
  Paper,
  Popper,
  Typography,
} from "@mui/material";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useNotes } from "@/components/notes/notes-provider";
import { childrenOf } from "@/lib/notes/notes-tree";
import type { NoteTreeItem } from "@/lib/api/notes-api";

/** Hover time before a submenu opens or switches, so crossing a row on the way doesn't. */
const HOVER_DELAY_MS = 120;

type FolderCrumbProps = {
  folder: NoteTreeItem;
  /** The note open in the editor, highlighted in the list. */
  currentNoteId: number;
};

/**
 * A folder in the breadcrumb. Folders have no page, so a click lists what is inside:
 * a note opens; hovering a subfolder opens its contents in a submenu to the side.
 */
export const FolderCrumb = ({ folder, currentNoteId }: FolderCrumbProps) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);

  return (
    <>
      <Button
        size="small"
        color="inherit"
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        sx={{
          textTransform: "none",
          fontSize: "inherit",
          fontWeight: "inherit",
          color: "inherit",
          minWidth: 0,
          px: 0.5,
          mx: -0.5,
        }}
      >
        {folder.title}
      </Button>

      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={close}
        // Submenus render outside this menu (in their own portal); let focus go there.
        disableEnforceFocus
        slotProps={{
          list: { dense: true },
          paper: { sx: { minWidth: 220, maxHeight: 360 } },
        }}
      >
        <FolderItems folderId={folder.id} currentNoteId={currentNoteId} onNavigate={close} />
      </Menu>
    </>
  );
};

type FolderItemsProps = {
  folderId: number;
  currentNoteId: number;
  /** Closes the whole menu after a note is opened. */
  onNavigate: () => void;
};

/** One level of the menu: the folder's children, plus the submenu of the hovered subfolder. */
const FolderItems = ({ folderId, currentNoteId, onNavigate }: FolderItemsProps) => {
  const router = useRouter();
  const { items } = useNotes();
  const [submenu, setSubmenu] = useState<{ id: number; anchor: HTMLElement } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const children = childrenOf(items, folderId);

  const cancelPending = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => cancelPending, []);

  /** Hovering a subfolder opens it; hovering a note closes any open submenu. */
  const hover = (item: NoteTreeItem, row: HTMLElement) => {
    cancelPending();
    timer.current = setTimeout(
      () => setSubmenu(item.kind === "folder" ? { id: item.id, anchor: row } : null),
      HOVER_DELAY_MS,
    );
  };

  const choose = (item: NoteTreeItem, row: HTMLElement) => {
    cancelPending();
    if (item.kind === "folder") {
      // Click (or Enter) opens it right away, for touch and keyboard.
      setSubmenu({ id: item.id, anchor: row });
      return;
    }
    onNavigate();
    router.push(`/content/${item.id}`);
  };

  if (children.length === 0)
    return (
      <MenuItem disabled>
        <Typography variant="body2" color="text.secondary">
          Pasta vazia
        </Typography>
      </MenuItem>
    );

  return (
    <>
      {children.map((item) => (
        <MenuItem
          key={item.id}
          selected={item.id === currentNoteId}
          onMouseEnter={(e) => hover(item, e.currentTarget)}
          onClick={(e) => choose(item, e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" && item.kind === "folder") choose(item, e.currentTarget);
          }}
          sx={submenu?.id === item.id ? { bgcolor: "action.hover" } : undefined}
        >
          <ListItemIcon>
            {item.kind === "folder" ? (
              <FolderOutlinedIcon fontSize="small" />
            ) : (
              <DescriptionOutlinedIcon fontSize="small" />
            )}
          </ListItemIcon>
          <ListItemText>{item.title}</ListItemText>
          {item.kind === "folder" && (
            <ChevronRightIcon fontSize="small" sx={{ color: "text.secondary", ml: 1 }} />
          )}
        </MenuItem>
      ))}

      {submenu && (
        <Popper
          open
          anchorEl={submenu.anchor}
          placement="right-start"
          // Above the parent menu, which is a modal.
          sx={(theme) => ({ zIndex: theme.zIndex.modal + 1 })}
        >
          <Paper
            elevation={8}
            // Reaching the submenu keeps it open even if the pointer crossed another row.
            onMouseEnter={cancelPending}
            sx={{ minWidth: 220, maxHeight: 360, overflowY: "auto" }}
          >
            <MenuList dense>
              <FolderItems
                folderId={submenu.id}
                currentNoteId={currentNoteId}
                onNavigate={onNavigate}
              />
            </MenuList>
          </Paper>
        </Popper>
      )}
    </>
  );
};
