import { TreeItem, TreeItemProps } from "@mui/x-tree-view";
import { useContext, useState, type SyntheticEvent } from "react";
import { useDraggable } from "@dnd-kit/core";
import { Box, IconButton, Stack } from "@mui/material";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import { DndTreeContext } from "./sidebar-tree-view";
import { ItemMenu } from "./item-menu";
import { useNotes } from "@/components/notes/notes-provider";

type ContentSlotProps = NonNullable<TreeItemProps["slotProps"]>["content"];

export const ITEM_ID_ATTR = "data-tree-item-id";

export const DraggableTreeItem = (props: TreeItemProps) => {
  const { itemId, slotProps, label } = props;
  const { activeId, dropTarget, contextMenuId, kindOf } = useContext(DndTreeContext);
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
          <ActionsButton itemId={Number(itemId)} />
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
          "data-context-menu": contextMenuId === itemId ? "" : undefined,
        } as ContentSlotProps,
      }}
    />
  );
};

/** "⋯" button on a row, shown on hover; same actions as the right-click menu. */
const ActionsButton = ({ itemId }: { itemId: number }) => {
  const { items } = useNotes();
  const { expand } = useContext(DndTreeContext);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const item = items.find((i) => i.id === itemId);

  // Clicks here must not toggle the folder, open the note or start a drag.
  const stop = (e: SyntheticEvent) => e.stopPropagation();

  if (!item) return null;

  return (
    <>
      <IconButton
        size="small"
        aria-label="Ações"
        onPointerDown={stop}
        onClick={(e) => {
          stop(e);
          setAnchor(e.currentTarget);
        }}
        sx={{ p: 0.25, opacity: anchor ? 1 : 0, ".MuiTreeItem-content:hover &": { opacity: 1 } }}
      >
        <MoreHorizIcon fontSize="small" />
      </IconButton>

      <ItemMenu
        item={item}
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        onFolderFilled={(id) => expand(String(id))}
      />
    </>
  );
};
