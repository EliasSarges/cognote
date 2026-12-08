"use client";

import { createContext, useContext, useState, type PropsWithChildren } from "react";
import { Typography } from "@mui/material";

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

export const SaveStatusLabel = () => {
  const { status } = useSaveStatus();

  return (
    <Typography
      variant="caption"
      color={status === "error" ? "error" : "text.secondary"}
      sx={{ mr: 1 }}
    >
      {status === "saving" && "Salvando..."}
      {status === "saved" && "Salvo"}
      {status === "error" && "Erro ao salvar"}
    </Typography>
  );
};
