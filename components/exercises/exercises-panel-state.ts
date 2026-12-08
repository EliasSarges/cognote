"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Open or closed survives reloads and note changes; it is a preference, not per note. */
const STORAGE_KEY = "cognote:exercises-panel-open";
const CHANGE_EVENT = "cognote:exercises-panel";

const subscribe = (listener: () => void) => {
  window.addEventListener("storage", listener);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
};

const read = () => localStorage.getItem(STORAGE_KEY) === "true";

/** Whether the exercise panel beside the editor is open; closed on the server. */
export const useExercisesPanel = () => {
  const open = useSyncExternalStore(subscribe, read, () => false);

  const setOpen = useCallback((value: boolean) => {
    localStorage.setItem(STORAGE_KEY, String(value));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { open, setOpen, toggle: () => setOpen(!open) };
};
