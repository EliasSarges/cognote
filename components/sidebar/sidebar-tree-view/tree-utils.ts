import type { NoteTreeItem } from "@/lib/api/notes-api";
import { childrenOf } from "@/lib/notes/notes-tree";

export type TreeNode = {
  id: string;
  label: string;
  children?: TreeNode[];
};

export type DropPosition = "before" | "after" | "inside";

/** Builds the RichTreeView tree from the API's flat list. */
export const buildTree = (
  items: NoteTreeItem[],
  parentId: number | null = null,
): TreeNode[] =>
  childrenOf(items, parentId).map((item) => {
    const children = buildTree(items, item.id);
    return {
      id: String(item.id),
      label: item.title,
      children: children.length ? children : undefined,
    };
  });

export const findNode = (nodes: TreeNode[], id: string): TreeNode | null => {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = node.children ? findNode(node.children, id) : null;
    if (found) return found;
  }
  return null;
};

/** `true` if `targetId` is `ancestorId` itself or one of its descendants. */
export const isSelfOrDescendant = (
  nodes: TreeNode[],
  ancestorId: string,
  targetId: string,
): boolean => {
  const ancestor = findNode(nodes, ancestorId);
  return ancestor ? findNode([ancestor], targetId) !== null : false;
};

/**
 * Turns a drop ("before"/"after"/"inside" a row) into what the API expects:
 * the new parent and the position among its children.
 */
export const resolveMove = (
  items: NoteTreeItem[],
  sourceId: number,
  targetId: number,
  position: DropPosition,
): { parentId: number | null; index: number } | null => {
  const target = items.find((item) => item.id === targetId);
  if (!target) return null;

  if (position === "inside") {
    const children = childrenOf(items, targetId).filter((c) => c.id !== sourceId);
    return { parentId: targetId, index: children.length };
  }

  const siblings = childrenOf(items, target.parentId).filter((s) => s.id !== sourceId);
  const targetIndex = siblings.findIndex((s) => s.id === targetId);

  return {
    parentId: target.parentId,
    index: position === "before" ? targetIndex : targetIndex + 1,
  };
};
