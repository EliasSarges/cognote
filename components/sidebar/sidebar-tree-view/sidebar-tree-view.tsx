"use client";

import {
  createContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { useParams, useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Box, Typography } from "@mui/material";
import { RichTreeView } from "@mui/x-tree-view";
import {
  buildTree,
  findNode,
  isSelfOrDescendant,
  resolveMove,
  type DropPosition,
  type TreeNode,
} from "./tree-utils";
import { DraggableTreeItem, ITEM_ID_ATTR } from "./draggable-tree-item";
import { ItemMenu } from "./item-menu";
import { useNotes } from "@/components/notes/notes-provider";
import { pathTo, searchByTitle } from "@/lib/notes/notes-tree";
import type { NoteKind } from "@/lib/api/notes-api";

const subscribeNothing = () => () => {};

/**
 * Where the drag began. A mouse drag starts from a MouseEvent (clientX/Y); a touch drag from a
 * TouchEvent, whose coordinates are in its touches.
 */
const startPoint = (event: Event | null): { x: number; y: number } | null => {
  if (typeof TouchEvent !== "undefined" && event instanceof TouchEvent) {
    const touch = event.touches[0] ?? event.changedTouches[0];
    return touch ? { x: touch.clientX, y: touch.clientY } : null;
  }
  if (event instanceof MouseEvent) return { x: event.clientX, y: event.clientY };
  return null;
};

/** How long to hover over a collapsed item before it expands. */
const AUTO_EXPAND_DELAY = 600;

type DropTarget = { id: string; position: DropPosition } | null;

/**
 * Placeholder rows while the list loads. They go through the real tree, so height,
 * indentation and spacing match the loaded rows; each label is a width for the skeleton bar.
 */
const SKELETON_ITEMS: TreeNode[] = [
  {
    id: "skeleton-1",
    label: "70%",
    kind: "folder",
    children: [{ id: "skeleton-2", label: "55%", kind: "note" }],
  },
  { id: "skeleton-3", label: "80%", kind: "note" },
  { id: "skeleton-4", label: "60%", kind: "note" },
  { id: "skeleton-5", label: "75%", kind: "folder" },
  { id: "skeleton-6", label: "50%", kind: "note" },
];
const SKELETON_EXPANDED = ["skeleton-1"];

export const DndTreeContext = createContext<{
  /** True while the rows are SKELETON_ITEMS. */
  loading: boolean;
  activeId: string | null;
  dropTarget: DropTarget;
  /** Row with the right-click menu open, highlighted while the menu is up. */
  contextMenuId: string | null;
  kindOf: (id: string) => NoteKind | undefined;
  expand: (id: string) => void;
}>({
  loading: false,
  activeId: null,
  dropTarget: null,
  contextMenuId: null,
  kindOf: () => undefined,
  expand: () => {},
});

/**
 * Folder: top 25% = before, bottom 25% = after, middle = inside.
 * Note: top half = before, bottom half = after (notes hold nothing).
 */
const getDropPosition = (
  pointerY: number,
  rect: { top: number; height: number },
  kind: NoteKind | undefined,
): DropPosition => {
  const offset = pointerY - rect.top;
  if (kind !== "folder") return offset < rect.height / 2 ? "before" : "after";
  if (offset < rect.height * 0.25) return "before";
  if (offset > rect.height * 0.75) return "after";
  return "inside";
};

export const SidebarTreeView = () => {
  const dndId = useId();
  const router = useRouter();
  const { slug } = useParams<{ slug?: string }>();
  const { items: notes, loading: notesLoading, error, moveNote, search } = useNotes();
  // The server always renders the skeleton. This tree can hydrate after the list arrived (it sits
  // in a Suspense boundary), so it keeps the skeleton until hydrated, matching the server HTML.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const loading = notesLoading || !hydrated;

  // While searching, only the matches and the folders leading to them are shown.
  const visibleIds = useMemo(() => searchByTitle(notes, search), [notes, search]);
  const items = useMemo(
    () => buildTree(visibleIds ? notes.filter((n) => visibleIds.has(n.id)) : notes),
    [notes, visibleIds],
  );
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  // Search results start with every folder open; the normal expansion is kept for later.
  // Recomputed during render when the result set changes (no effect needed).
  const [searchExpanded, setSearchExpanded] = useState<string[]>([]);
  const [expandedFor, setExpandedFor] = useState<Set<number> | null>(null);
  if (visibleIds !== expandedFor) {
    setExpandedFor(visibleIds);
    setSearchExpanded(
      notes.filter((n) => n.kind === "folder" && visibleIds?.has(n.id)).map((n) => String(n.id)),
    );
  }
  const shownExpanded = visibleIds ? searchExpanded : expandedItems;
  const setShownExpanded = visibleIds ? setSearchExpanded : setExpandedItems;

  // Expand the ancestors of the open note so it is visible in the tree.
  // Adjusts state during render when the selected note changes (no effect needed).
  const [revealedSlug, setRevealedSlug] = useState<string | undefined>();
  if (slug !== revealedSlug && notes.some((n) => String(n.id) === slug)) {
    setRevealedSlug(slug);
    const ancestors = pathTo(notes, Number(slug))
      .slice(0, -1)
      .map((n) => String(n.id));
    setExpandedItems((prev) => [...new Set([...prev, ...ancestors])]);
  }
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget>(null);
  const expandTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mouse: a small movement starts the drag, so clicks still select/expand.
  // Touch: a long press does, so a swipe still scrolls the list.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const clearExpandTimer = () => {
    if (expandTimer.current) clearTimeout(expandTimer.current);
    expandTimer.current = null;
  };

  useEffect(() => clearExpandTimer, []);

  const reset = () => {
    clearExpandTimer();
    setActiveId(null);
    setDropTarget(null);
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
  };

  /**
   * Finds the row under the pointer and where to drop relative to it.
   * Reads the DOM directly because dnd-kit's `over` lags one move behind.
   */
  const resolveDropTarget = (
    activeItemId: string,
    { activatorEvent, delta }: Pick<DragMoveEvent, "activatorEvent" | "delta">,
  ): DropTarget => {
    const start = startPoint(activatorEvent);
    if (!start) return null;
    const x = start.x + delta.x;
    const y = start.y + delta.y;

    const row = document
      .elementsFromPoint(x, y)
      .map((el) => el.closest<HTMLElement>(`[${ITEM_ID_ATTR}]`))
      .find((el) => el !== null);
    const overId = row?.getAttribute(ITEM_ID_ATTR);

    // Dropping onto itself or into its own subtree is not allowed.
    if (!row || !overId || isSelfOrDescendant(items, activeItemId, overId)) return null;

    return {
      id: overId,
      position: getDropPosition(y, row.getBoundingClientRect(), findNode(items, overId)?.kind),
    };
  };

  const handleDragMove = (event: DragMoveEvent) => {
    const target = resolveDropTarget(String(event.active.id), event);

    if (target?.id === dropTarget?.id && target?.position === dropTarget?.position) return;

    setDropTarget(target);
    clearExpandTimer();

    if (!target || target.position !== "inside") return;

    const overNode = findNode(items, target.id);
    if (overNode?.children?.length && !shownExpanded.includes(target.id)) {
      expandTimer.current = setTimeout(() => {
        setShownExpanded((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
      }, AUTO_EXPAND_DELAY);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    // Whatever happens below, the drag is over: never leave a row stuck as "dragging".
    try {
      const sourceId = String(event.active.id);
      const target = resolveDropTarget(sourceId, event);

      const move = target
        ? resolveMove(notes, Number(sourceId), Number(target.id), target.position)
        : null;

      if (target && move) {
        void moveNote(Number(sourceId), move.parentId, move.index);

        if (target.position === "inside") {
          setShownExpanded((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
        }
      }
    } finally {
      reset();
    }
  };

  const activeNode = activeId ? findNode(items, activeId) : null;

  const kindOf = (id: string) => notes.find((n) => String(n.id) === id)?.kind;

  const expand = (id: string) =>
    setShownExpanded((prev) => (prev.includes(id) ? prev : [...prev, id]));

  // Right-click menu, only on a row; empty space keeps the browser's own menu.
  const [contextMenu, setContextMenu] = useState<{
    top: number;
    left: number;
    itemId: string;
  } | null>(null);

  const handleContextMenu = (e: MouseEvent) => {
    const itemId = (e.target as HTMLElement)
      .closest(`[${ITEM_ID_ATTR}]`)
      ?.getAttribute(ITEM_ID_ATTR);
    if (!itemId) return;

    e.preventDefault();
    // A long press on touch screens both starts a drag and fires this; the drag wins.
    if (activeId) return;
    setContextMenu({ top: e.clientY, left: e.clientX, itemId });
  };

  const contextItem = contextMenu
    ? (notes.find((n) => String(n.id) === contextMenu.itemId) ?? null)
    : null;

  const content = (() => {
    if (error && hydrated)
      return (
        <Typography variant="body2" color="error">
          Não foi possível carregar as notas: {error}
        </Typography>
      );

    if (!loading && !items.length)
      return (
        <Typography variant="body2" color="text.secondary">
          {visibleIds ? `Nada encontrado para "${search.trim()}".` : "Nenhuma nota ainda."}
        </Typography>
      );

    return (
      <DndContext
        id={dndId}
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onDragCancel={reset}
      >
        <DndTreeContext.Provider
          value={{
            loading,
            activeId,
            dropTarget,
            contextMenuId: contextMenu?.itemId ?? null,
            kindOf,
            expand,
          }}
        >
          <RichTreeView
            items={loading ? SKELETON_ITEMS : items}
            expandedItems={loading ? SKELETON_EXPANDED : shownExpanded}
            onExpandedItemsChange={(_, ids) => !loading && setShownExpanded(ids)}
            selectedItems={slug ?? null}
            // A folder only expands/collapses (the tree does that); a note opens in the editor.
            onItemClick={(_, itemId) => {
              if (kindOf(itemId) === "note") router.push(`/content/${itemId}`);
            }}
            slots={{ item: DraggableTreeItem }}
            sx={(theme) => ({
              "& [data-dragging]": { opacity: 0.4 },
              // Same 12px inner gutter as the other sidebar rows, so the arrows line up with the
              // Revisar icon and the "⋯" with its badge. MUI indents children through this same
              // padding (indentation × depth); keep that part, or every level looks the same.
              "& .MuiTreeItem-content": {
                paddingLeft:
                  "calc(12px + var(--TreeView-itemChildrenIndentation) * var(--TreeView-itemDepth))",
                paddingRight: "10px",
              },
              // A guide line from an open folder's arrow down through its items, so it's clear
              // what belongs to it. The group inherits its folder's depth: 12px gutter + half
              // the 16px arrow, plus that depth's indentation.
              "& .MuiTreeItem-groupTransition": {
                position: "relative",
                "&::before": {
                  content: '""',
                  position: "absolute",
                  top: 2,
                  bottom: 6,
                  left: "calc(19.5px + var(--TreeView-itemChildrenIndentation) * var(--TreeView-itemDepth))",
                  width: "1px",
                  bgcolor: theme.palette.divider,
                },
              },
              // The open note: accent text on the accent tint.
              "& .MuiTreeItem-content.Mui-selected": {
                color: theme.palette.primary.dark,
                fontWeight: 500,
              },
              "& [data-context-menu]": { backgroundColor: theme.palette.action.hover },
              "& [data-drop-position='inside']": {
                outline: `2px solid ${theme.palette.primary.main}`,
                outlineOffset: -2,
                backgroundColor: theme.palette.action.hover,
              },
              "& [data-drop-position='before'], & [data-drop-position='after']": {
                "&::after": {
                  content: '""',
                  position: "absolute",
                  left: "calc(var(--TreeView-itemChildrenIndentation) * var(--TreeView-itemDepth))",
                  right: 0,
                  height: 2,
                  backgroundColor: theme.palette.primary.main,
                  pointerEvents: "none",
                },
              },
              "& [data-drop-position='before']::after": { top: -1 },
              "& [data-drop-position='after']::after": { bottom: -1 },
            })}
          />
        </DndTreeContext.Provider>

        <DragOverlay dropAnimation={null}>
          {activeNode ? (
            <Box
              sx={{
                px: 1.5,
                py: 0.5,
                borderRadius: 1,
                bgcolor: "background.paper",
                boxShadow: 3,
                fontSize: "0.875rem",
                width: "fit-content",
                cursor: "grabbing",
              }}
            >
              {activeNode.label}
            </Box>
          ) : null}
        </DragOverlay>
      </DndContext>
    );
  })();

  return (
    <Box
      onContextMenu={handleContextMenu}
      sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column" }}
    >
      {content}

      <ItemMenu
        item={contextItem}
        // Only for an existing row: a null item would show the root menu.
        open={contextItem !== null}
        anchorPosition={contextMenu ? { top: contextMenu.top, left: contextMenu.left } : undefined}
        onClose={() => setContextMenu(null)}
        onFolderFilled={(id) => expand(String(id))}
      />
    </Box>
  );
};
