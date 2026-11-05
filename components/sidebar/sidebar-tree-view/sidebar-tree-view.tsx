"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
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
import { Box } from "@mui/material";
import { RichTreeView, TreeItem, type TreeItemProps } from "@mui/x-tree-view";
import {
  findNode,
  isSelfOrDescendant,
  moveNode,
  type DropPosition,
  type TreeNode,
} from "./tree-utils";
import { DraggableTreeItem, ITEM_ID_ATTR } from "./draggable-tree-item";

const INITIAL_ITEMS: TreeNode[] = [
  {
    id: "1",
    label: "Note 1",
    children: [
      { id: "1-1", label: "Subnote 1" },
      { id: "1-2", label: "Subnote 2" },
    ],
  },
  { id: "2", label: "Note 2" },
  { id: "3", label: "Note 3" },
];

/** Marks each row's content element so the drop target can be found under the pointer. */

/** How long to hover over a collapsed item before it expands. */
const AUTO_EXPAND_DELAY = 600;

type DropTarget = { id: string; position: DropPosition } | null;

export const DndTreeContext = createContext<{
  activeId: string | null;
  dropTarget: DropTarget;
}>({ activeId: null, dropTarget: null });

/** Top 25% = before, bottom 25% = after, middle = inside. */
const getDropPosition = (
  pointerY: number,
  rect: { top: number; height: number },
) => {
  const offset = pointerY - rect.top;
  if (offset < rect.height * 0.25) return "before";
  if (offset > rect.height * 0.75) return "after";
  return "inside";
};

export const SidebarTreeView = () => {
  const dndId = useId();
  const [items, setItems] = useState<TreeNode[]>(INITIAL_ITEMS);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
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
      position: getDropPosition(y, row.getBoundingClientRect()),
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
    if (overNode?.children?.length && !expandedItems.includes(target.id)) {
      expandTimer.current = setTimeout(() => {
        setExpandedItems((prev) =>
          prev.includes(target.id) ? prev : [...prev, target.id],
        );
      }, AUTO_EXPAND_DELAY);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const sourceId = String(event.active.id);
    const target = resolveDropTarget(sourceId, event);

    if (target) {
      setItems((prev) => moveNode(prev, sourceId, target.id, target.position));

      if (target.position === "inside") {
        setExpandedItems((prev) =>
          prev.includes(target.id) ? prev : [...prev, target.id],
        );
      }
    }
    reset();
  };

  const activeNode = activeId ? findNode(items, activeId) : null;

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onDragCancel={reset}
    >
      <DndTreeContext.Provider value={{ activeId, dropTarget }}>
        <RichTreeView
          items={items}
          expandedItems={expandedItems}
          onExpandedItemsChange={(_, ids) => setExpandedItems(ids)}
          slots={{ item: DraggableTreeItem }}
          sx={(theme) => ({
            "& [data-dragging]": { opacity: 0.4 },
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
};
