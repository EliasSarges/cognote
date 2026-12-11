import { useSyncExternalStore } from "react";
import type { ExerciseInput } from "@/lib/api/exercises-api";

/** An exercise started outside the panel (e.g. a cloze from text selected in the note). */
export type ExerciseDraft = { id: number; noteId: number; input: Partial<ExerciseInput> };

let draft: ExerciseDraft | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Hands a draft to the exercises panel, which opens it in its form. */
export const startExerciseDraft = (noteId: number, input: Partial<ExerciseInput>) => {
  draft = { id: nextId++, noteId, input };
  listeners.forEach((l) => l());
};

export const clearExerciseDraft = () => {
  draft = null;
  listeners.forEach((l) => l());
};

export const useExerciseDraft = () =>
  useSyncExternalStore(
    subscribe,
    () => draft,
    () => null,
  );
