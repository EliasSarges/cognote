import { TreeItem, TreeItemProps } from "@mui/x-tree-view";
import { useContext, useState, type SyntheticEvent } from "react";
import { useDraggable } from "@dnd-kit/core";
import { Box, IconButton, Skeleton, Stack } from "@mui/material";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import { DndTreeContext } from "./sidebar-tree-view";
import { ItemMenu } from "./item-menu";
import { useNotes } from "@/components/notes/notes-provider";
import { normalizeForSearch } from "@/lib/notes/notes-tree";

type ContentSlotProps = NonNullable<TreeItemProps["slotProps"]>["content"];

export const ITEM_ID_ATTR = "data-tree-item-id";

export const DraggableTreeItem = (props: TreeItemProps) => {
  const { itemId, slotProps, label } = props;
  const { loading, activeId, dropTarget, contextMenuId, kindOf } = useContext(DndTreeContext);
  const isFolder = kindOf(itemId) === "folder";

  const { setNodeRef, listeners } = useDraggable({ id: itemId, disabled: loading });

  // Placeholder row: same TreeItem (height, indent); the label is the skeleton bar's width.
  if (loading)
    return (
      <TreeItem
        {...props}
        label={
          <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
            <Skeleton variant="rounded" width={20} height={20} />
            <Skeleton variant="text" width={String(label)} />
          </Stack>
        }
      />
    );

  const dropPosition = dropTarget?.id === itemId ? dropTarget.position : undefined;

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
          {/* One line per row: a long title ends in "…" and shows whole on hover. */}
          <Box
            component="span"
            title={String(label)}
            sx={{
              flexGrow: 1,
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            <HighlightedTitle title={String(label)} />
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

/** The title with the part that matches the sidebar search marked. */
const HighlightedTitle = ({ title }: { title: string }) => {
  const { search } = useNotes();
  const needle = normalizeForSearch(search.trim());
  // normalizeForSearch keeps one char per char, so the index is valid in the original title.
  const start = needle ? normalizeForSearch(title).indexOf(needle) : -1;

  if (start < 0) return title;

  const end = start + needle.length;
  return (
    <>
      {title.slice(0, start)}
      {/* Solid accent with light text: stays visible on the selected row's accent tint too. */}
      <Box
        component="mark"
        sx={{
          bgcolor: "primary.main",
          color: "primary.contrastText",
          borderRadius: 0.5,
          px: 0.25,
        }}
      >
        {title.slice(start, end)}
      </Box>
      {title.slice(end)}
    </>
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
        sx={{
          p: 0.25,
          opacity: anchor ? 1 : 0,
          ".MuiTreeItem-content:hover &": { opacity: 1 },
          // Touch screens have no hover to reveal it.
          "@media (hover: none)": { opacity: 1 },
        }}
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
