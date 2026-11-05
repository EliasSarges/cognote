export type TreeNode = {
  id: string;
  label: string;
  children?: TreeNode[];
};

export type DropPosition = "before" | "after" | "inside";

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

const removeNode = (
  nodes: TreeNode[],
  id: string,
): { tree: TreeNode[]; removed: TreeNode | null } => {
  let removed: TreeNode | null = null;
  const tree: TreeNode[] = [];

  for (const node of nodes) {
    if (node.id === id) {
      removed = node;
      continue;
    }
    if (node.children && !removed) {
      const result = removeNode(node.children, id);
      if (result.removed) {
        removed = result.removed;
        tree.push({ ...node, children: result.tree });
        continue;
      }
    }
    tree.push(node);
  }

  return { tree, removed };
};

const insertNode = (
  nodes: TreeNode[],
  targetId: string,
  position: DropPosition,
  node: TreeNode,
): TreeNode[] => {
  const index = nodes.findIndex((n) => n.id === targetId);

  if (index !== -1) {
    if (position === "inside") {
      const target = nodes[index];
      const next = [...nodes];
      next[index] = { ...target, children: [...(target.children ?? []), node] };
      return next;
    }
    const next = [...nodes];
    next.splice(position === "before" ? index : index + 1, 0, node);
    return next;
  }

  return nodes.map((n) =>
    n.children
      ? { ...n, children: insertNode(n.children, targetId, position, node) }
      : n,
  );
};

export const moveNode = (
  nodes: TreeNode[],
  sourceId: string,
  targetId: string,
  position: DropPosition,
): TreeNode[] => {
  if (isSelfOrDescendant(nodes, sourceId, targetId)) return nodes;

  const { tree, removed } = removeNode(nodes, sourceId);
  if (!removed) return nodes;

  return insertNode(tree, targetId, position, removed);
};
