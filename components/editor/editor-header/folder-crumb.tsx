"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNotes } from "@/components/notes/notes-provider";
import { childrenOf } from "@/lib/notes/notes-tree";
import type { NoteTreeItem } from "@/lib/api/notes-api";

type FolderCrumbProps = {
  folder: NoteTreeItem;
  /** The note open in the editor, highlighted in the list. */
  currentNoteId: number;
};

/**
 * A folder in the breadcrumb. Folders have no page, so a click lists what is inside:
 * a note opens; a subfolder shows its own contents in the same menu, with a way back.
 */
export const FolderCrumb = ({ folder, currentNoteId }: FolderCrumbProps) => {
  const router = useRouter();
  const { items } = useNotes();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  // Folders entered from this crumb; the last one is the one being listed.
  const [trail, setTrail] = useState<NoteTreeItem[]>([]);

  const shown = trail.at(-1) ?? folder;
  const children = childrenOf(items, shown.id);

  const close = () => setAnchor(null);

  const choose = (item: NoteTreeItem) => {
    if (item.kind === "folder") {
      setTrail((prev) => [...prev, item]);
      return;
    }
    close();
    router.push(`/content/${item.id}`);
  };

  return (
    <>
      <Button
        size="small"
        color="inherit"
        onClick={(e) => {
          setTrail([]);
          setAnchor(e.currentTarget);
        }}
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
        slotProps={{
          list: { dense: true },
          paper: { sx: { minWidth: 220, maxHeight: 360 } },
        }}
      >
        {trail.length > 0 && [
          <MenuItem key="back" onClick={() => setTrail((prev) => prev.slice(0, -1))}>
            <ListItemIcon>
              <ArrowBackIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{(trail.at(-2) ?? folder).title}</ListItemText>
          </MenuItem>,
          <Divider key="divider" />,
        ]}

        {children.length === 0 && (
          <MenuItem disabled>
            <Typography variant="body2" color="text.secondary">
              Pasta vazia
            </Typography>
          </MenuItem>
        )}

        {children.map((item) => (
          <MenuItem
            key={item.id}
            selected={item.id === currentNoteId}
            onClick={() => choose(item)}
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
      </Menu>
    </>
  );
};
