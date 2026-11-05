import { TreeItem, TreeItemProps } from "@mui/x-tree-view";
import { useContext } from "react";
import { DndTreeContext } from "./sidebar-tree-view";
import { useDraggable } from "@dnd-kit/core";

type ContentSlotProps = NonNullable<TreeItemProps["slotProps"]>["content"];

export const ITEM_ID_ATTR = "data-tree-item-id";

export const DraggableTreeItem = (props: TreeItemProps) => {
  const { itemId, slotProps } = props;
  const { activeId, dropTarget } = useContext(DndTreeContext);

  const { setNodeRef, listeners } = useDraggable({ id: itemId });

  const dropPosition =
    dropTarget?.id === itemId ? dropTarget.position : undefined;

  return (
    <TreeItem
      {...props}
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
