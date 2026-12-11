"use client";

import { createContext, useContext, useState, type PropsWithChildren } from "react";
import { CircularProgress, Stack, Typography } from "@mui/material";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";

export type SaveStatus = "saved" | "saving" | "error";

const SaveStatusContext = createContext<{
  status: SaveStatus;
  setStatus: (status: SaveStatus) => void;
}>({ status: "saved", setStatus: () => {} });

/** Shares the open note's save status between the editor (writes it) and the header (shows it). */
export const SaveStatusProvider = ({ children }: PropsWithChildren) => {
  const [status, setStatus] = useState<SaveStatus>("saved");
  return (
    <SaveStatusContext.Provider value={{ status, setStatus }}>
      {children}
    </SaveStatusContext.Provider>
  );
};

export const useSaveStatus = () => useContext(SaveStatusContext);

/**
 * The header's feedback: whether the open note is saved, being saved or being reloaded.
 * The text hides on phones; the icon stays, with the text as its accessible name.
 */
export const SaveStatusLabel = ({ refreshing = false }: { refreshing?: boolean }) => {
  const { status } = useSaveStatus();
  const state = refreshing ? "refreshing" : status;
  const text = {
    saved: "Salvo",
    saving: "Salvando…",
    refreshing: "Atualizando…",
    error: "Erro ao salvar",
  }[state];
  const busy = state === "saving" || state === "refreshing";

  return (
    <Stack
      direction="row"
      role="status"
      aria-label={text}
      sx={{
        alignItems: "center",
        gap: 0.5,
        px: 1,
        color: state === "error" ? "error.main" : "text.secondary",
      }}
    >
      {busy && <CircularProgress size={12} thickness={5} color="inherit" />}
      {state === "saved" && <CheckRoundedIcon sx={{ fontSize: 16 }} />}
      {state === "error" && <ErrorOutlineRoundedIcon sx={{ fontSize: 16 }} />}
      <Typography
        variant="caption"
        sx={{ display: { xs: state === "error" ? "block" : "none", sm: "block" } }}
      >
        {text}
      </Typography>
    </Stack>
  );
};
