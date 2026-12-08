import type { NoteTreeItem } from "@/lib/api/notes-api";

/** Children of `parentId` (null = root), in order. */
export const childrenOf = (items: NoteTreeItem[], parentId: number | null) =>
  items.filter((item) => item.parentId === parentId).sort((a, b) => a.sort - b.sort);

/** Path from the root down to the note, the note included. */
export const pathTo = (items: NoteTreeItem[], id: number): NoteTreeItem[] => {
  const byId = new Map(items.map((item) => [item.id, item]));
  const path: NoteTreeItem[] = [];

  for (let current = byId.get(id); current;) {
    path.unshift(current);
    current = current.parentId === null ? undefined : byId.get(current.parentId);
  }

  return path;
};

/** Ids of the note and all of its descendants. */
export const subtreeIds = (items: NoteTreeItem[], id: number): Set<number> => {
  const ids = new Set([id]);
  let grew = true;

  while (grew) {
    grew = false;
    for (const item of items) {
      if (item.parentId !== null && ids.has(item.parentId) && !ids.has(item.id)) {
        ids.add(item.id);
        grew = true;
      }
    }
  }

  return ids;
};

/**
 * Same move the server does: puts the note under `parentId` at `index`
 * and renumbers the new siblings.
 */
export const moveInList = (
  items: NoteTreeItem[],
  id: number,
  parentId: number | null,
  index: number,
): NoteTreeItem[] => {
  const moved = items.find((item) => item.id === id);
  if (!moved) return items;

  const siblings = childrenOf(items, parentId).filter((item) => item.id !== id);
  siblings.splice(Math.min(index, siblings.length), 0, { ...moved, parentId });

  const newSort = new Map(siblings.map((item, i) => [item.id, i]));

  return items.map((item) =>
    newSort.has(item.id)
      ? {
          ...item,
          parentId: item.id === id ? parentId : item.parentId,
          sort: newSort.get(item.id)!,
        }
      : item,
  );
};

/** Lowercase without accents, one output char per input char, so match positions line up. */
export const normalizeForSearch = (text: string) =>
  Array.from(text, (char) => {
    const plain = char
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
    return plain.length === 1 ? plain : char.toLowerCase();
  }).join("");

/**
 * Items whose title contains `query` (ignoring case and accents), plus every folder
 * on the way to them, so the filtered tree keeps its shape. Null when the query is blank.
 */
export const searchByTitle = (items: NoteTreeItem[], query: string): Set<number> | null => {
  const needle = normalizeForSearch(query.trim());
  if (!needle) return null;

  const byId = new Map(items.map((item) => [item.id, item]));
  const visible = new Set<number>();

  for (const item of items) {
    if (!normalizeForSearch(item.title).includes(needle)) continue;

    for (let current: NoteTreeItem | undefined = item; current && !visible.has(current.id);) {
      visible.add(current.id);
      current = current.parentId === null ? undefined : byId.get(current.parentId);
    }
  }

  return visible;
};
