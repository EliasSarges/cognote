"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { useParams, useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Box, CircularProgress, Typography } from "@mui/material";
import { RichTreeView, TreeItem, type TreeItemProps } from "@mui/x-tree-view";
import {
  buildTree,
  findNode,
  isSelfOrDescendant,
  resolveMove,
  type DropPosition,
} from "./tree-utils";
import { DraggableTreeItem, ITEM_ID_ATTR } from "./draggable-tree-item";
import { ItemMenu } from "./item-menu";
import { useNotes } from "@/components/notes/notes-provider";
import { pathTo, searchByTitle } from "@/lib/notes/notes-tree";
import type { NoteKind } from "@/lib/api/notes-api";

/** How long to hover over a collapsed item before it expands. */
const AUTO_EXPAND_DELAY = 600;

type DropTarget = { id: string; position: DropPosition } | null;

export const DndTreeContext = createContext<{
  activeId: string | null;
  dropTarget: DropTarget;
  /** Row with the right-click menu open, highlighted while the menu is up. */
  contextMenuId: string | null;
  kindOf: (id: string) => NoteKind | undefined;
  expand: (id: string) => void;
}>({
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
  const { items: notes, loading, error, moveNote, search } = useNotes();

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

  // Require a small movement before dragging so clicks still select/expand.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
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
    const { clientX, clientY } = activatorEvent as PointerEvent;
    const x = clientX + delta.x;
    const y = clientY + delta.y;

    const row = document
      .elementsFromPoint(x, y)
      .map((el) => el.closest<HTMLElement>(`[${ITEM_ID_ATTR}]`))
      .find((el) => el !== null);
    const overId = row?.getAttribute(ITEM_ID_ATTR);

    // Dropping onto itself or into its own subtree is not allowed.
    if (!row || !overId || isSelfOrDescendant(items, activeItemId, overId))
      return null;

    return {
      id: overId,
      position: getDropPosition(y, row.getBoundingClientRect(), findNode(items, overId)?.kind),
    };
  };

  const handleDragMove = (event: DragMoveEvent) => {
    const target = resolveDropTarget(String(event.active.id), event);

    if (
      target?.id === dropTarget?.id &&
      target?.position === dropTarget?.position
    )
      return;

    setDropTarget(target);
    clearExpandTimer();

    if (!target || target.position !== "inside") return;

    const overNode = findNode(items, target.id);
    if (overNode?.children?.length && !shownExpanded.includes(target.id)) {
      expandTimer.current = setTimeout(() => {
        setShownExpanded((prev) =>
          prev.includes(target.id) ? prev : [...prev, target.id],
        );
      }, AUTO_EXPAND_DELAY);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const sourceId = String(event.active.id);
    const target = resolveDropTarget(sourceId, event);

    const move = target
      ? resolveMove(notes, Number(sourceId), Number(target.id), target.position)
      : null;

    if (target && move) {
      void moveNote(Number(sourceId), move.parentId, move.index);

      if (target.position === "inside") {
        setShownExpanded((prev) =>
          prev.includes(target.id) ? prev : [...prev, target.id],
        );
      }
    }
    reset();
  };

  const activeNode = activeId ? findNode(items, activeId) : null;

  const kindOf = (id: string) => notes.find((n) => String(n.id) === id)?.kind;

  const expand = (id: string) =>
    setShownExpanded((prev) => (prev.includes(id) ? prev : [...prev, id]));

  // Right-click menu: on a row it acts on that item; on empty space, on the root.
  const [contextMenu, setContextMenu] = useState<{
    top: number;
    left: number;
    itemId: string | null;
  } | null>(null);

  const handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    const row = (e.target as HTMLElement).closest(`[${ITEM_ID_ATTR}]`);
    setContextMenu({
      top: e.clientY,
      left: e.clientX,
      itemId: row?.getAttribute(ITEM_ID_ATTR) ?? null,
    });
  };

  const contextItem = contextMenu?.itemId
    ? (notes.find((n) => String(n.id) === contextMenu.itemId) ?? null)
    : null;

  const content = (() => {
    if (loading) return <CircularProgress size={20} sx={{ alignSelf: "center" }} />;

    if (error)
      return (
        <Typography variant="body2" color="error">
          Não foi possível carregar as notas: {error}
        </Typography>
      );

    if (!items.length)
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
          value={{ activeId, dropTarget, contextMenuId: contextMenu?.itemId ?? null, kindOf, expand }}
        >
          <RichTreeView
            items={items}
            expandedItems={shownExpanded}
            onExpandedItemsChange={(_, ids) => setShownExpanded(ids)}
            selectedItems={slug ?? null}
            // A folder only expands/collapses (the tree does that); a note opens in the editor.
            onItemClick={(_, itemId) => {
              if (kindOf(itemId) === "note") router.push(`/content/${itemId}`);
            }}
            slots={{ item: DraggableTreeItem }}
            sx={(theme) => ({
              "& [data-dragging]": { opacity: 0.4 },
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
    // Fills the free space of the sidebar, so a right click below the last item still works.
    <Box
      onContextMenu={handleContextMenu}
      sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column" }}
    >
      {content}

      <ItemMenu
        item={contextItem}
        open={contextMenu !== null}
        anchorPosition={contextMenu ? { top: contextMenu.top, left: contextMenu.left } : undefined}
        onClose={() => setContextMenu(null)}
        onFolderFilled={(id) => expand(String(id))}
      />
    </Box>
  );
};
