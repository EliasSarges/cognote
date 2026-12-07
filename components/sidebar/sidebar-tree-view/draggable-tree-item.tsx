import { TreeItem, TreeItemProps } from "@mui/x-tree-view";
import { useContext, useState, type MouseEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDraggable } from "@dnd-kit/core";
import { Box, IconButton, ListItemIcon, Menu, MenuItem, Stack } from "@mui/material";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { DndTreeContext } from "./sidebar-tree-view";
import { useNotes } from "@/components/notes/notes-provider";
import { subtreeIds } from "@/lib/notes/notes-tree";

type ContentSlotProps = NonNullable<TreeItemProps["slotProps"]>["content"];

export const ITEM_ID_ATTR = "data-tree-item-id";

export const DraggableTreeItem = (props: TreeItemProps) => {
  const { itemId, slotProps, label } = props;
  const { activeId, dropTarget, kindOf } = useContext(DndTreeContext);
  const isFolder = kindOf(itemId) === "folder";

  const { setNodeRef, listeners } = useDraggable({ id: itemId });

  const dropPosition =
    dropTarget?.id === itemId ? dropTarget.position : undefined;

  return (
    <TreeItem
      {...props}
      label={
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, minWidth: 0 }}>
          {isFolder ? (
            <FolderOutlinedIcon fontSize="small" sx={{ color: "text.secondary" }} />
          ) : (
            <DescriptionOutlinedIcon fontSize="small" sx={{ color: "text.secondary" }} />
          )}
          <Box component="span" sx={{ flexGrow: 1, overflow: "hidden", textOverflow: "ellipsis" }}>
            {label}
          </Box>
          {isFolder && <FolderMenu folderId={Number(itemId)} title={String(label)} />}
        </Stack>
      }
      slotProps={{
        ...slotProps,
        content: {
          ...listeners,
          ref: setNodeRef,
          [ITEM_ID_ATTR]: itemId,
          "data-drop-position": dropPosition,
          "data-dragging": activeId === itemId ? "" : undefined,
        } as ContentSlotProps,
      }}
    />
  );
};

/** "⋯" button on a folder row; shown on hover. */
const FolderMenu = ({ folderId, title }: { folderId: number; title: string }) => {
  const router = useRouter();
  const { slug } = useParams<{ slug?: string }>();
  const { items, createItem, renameItem, deleteNote } = useNotes();
  const { expand } = useContext(DndTreeContext);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  // Clicks here must not toggle the folder or start a drag.
  const stop = (e: MouseEvent) => e.stopPropagation();

  const run = (action: () => Promise<unknown>) => (e: MouseEvent) => {
    stop(e);
    setAnchor(null);
    void action();
  };

  const newNote = run(async () => {
    expand(String(folderId));
    await createItem(folderId, "note");
  });

  const newFolder = run(async () => {
    const name = window.prompt("Nome da pasta:");
    if (name === null) return;
    await createItem(folderId, "folder", name);
    expand(String(folderId));
  });

  const rename = run(async () => {
    const name = window.prompt("Novo nome da pasta:", title);
    if (name !== null) await renameItem(folderId, name);
  });

  const remove = run(async () => {
    if (!window.confirm(`Apagar a pasta "${title}" e tudo que tem dentro?`)) return;

    const openNoteIsInside = slug !== undefined && subtreeIds(items, folderId).has(Number(slug));
    await deleteNote(folderId);
    if (openNoteIsInside) router.push("/");
  });

  return (
    <>
      <IconButton
        size="small"
        aria-label="Ações da pasta"
        className="folder-actions"
        onPointerDown={stop}
        onClick={(e) => {
          stop(e);
          setAnchor(e.currentTarget);
        }}
        sx={{ p: 0.25, opacity: anchor ? 1 : 0, ".MuiTreeItem-content:hover &": { opacity: 1 } }}
      >
        <MoreHorizIcon fontSize="small" />
      </IconButton>

      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        onClick={stop}
        onPointerDown={stop}
      >
        <MenuItem onClick={newNote}>
          <ListItemIcon><NoteAddOutlinedIcon fontSize="small" /></ListItemIcon>
          Nova nota aqui
        </MenuItem>
        <MenuItem onClick={newFolder}>
          <ListItemIcon><CreateNewFolderOutlinedIcon fontSize="small" /></ListItemIcon>
          Nova pasta aqui
        </MenuItem>
        <MenuItem onClick={rename}>
          <ListItemIcon><EditOutlinedIcon fontSize="small" /></ListItemIcon>
          Renomear
        </MenuItem>
        <MenuItem onClick={remove} sx={{ color: "error.main" }}>
          <ListItemIcon><DeleteOutlineIcon fontSize="small" color="error" /></ListItemIcon>
          Apagar pasta
        </MenuItem>
      </Menu>
    </>
  );
};
