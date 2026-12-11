"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useMediaQuery, useTheme } from "@mui/material";

/**
 * Desktop: a column beside the editor whose open/closed state is a saved preference.
 * Small screens: a sheet over the note, opened on demand and never saved, so opening a note
 * doesn't cover it.
 */
const STORAGE_KEY = "cognote:exercises-panel-open";
const CHANGE_EVENT = "cognote:exercises-panel";

let sheetOpen = false;

const subscribe = (listener: () => void) => {
  window.addEventListener("storage", listener);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
};

const readColumn = () => localStorage.getItem(STORAGE_KEY) === "true";
const readSheet = () => sheetOpen;
const notify = () => window.dispatchEvent(new Event(CHANGE_EVENT));

/** Whether the exercise panel is open, and in which form; closed on the server. */
export const useExercisesPanel = () => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const open = useSyncExternalStore(subscribe, isDesktop ? readColumn : readSheet, () => false);

  const setOpen = useCallback(
    (value: boolean) => {
      if (isDesktop) localStorage.setItem(STORAGE_KEY, String(value));
      else sheetOpen = value;
      notify();
    },
    [isDesktop],
  );

  return { open, setOpen, toggle: () => setOpen(!open), isDesktop };
};
