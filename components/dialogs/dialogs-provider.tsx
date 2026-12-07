"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type FormEvent,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";

type ConfirmOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  /** Red confirm button, for destructive actions. */
  danger?: boolean;
};

type PromptOptions = {
  title: string;
  label?: string;
  defaultValue?: string;
  confirmLabel?: string;
};

type DialogsContextValue = {
  /** Resolves to true when confirmed, false when cancelled. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Resolves to the typed text, or null when cancelled. */
  prompt: (options: PromptOptions) => Promise<string | null>;
};

type OpenDialog =
  | { kind: "confirm"; options: ConfirmOptions; resolve: (value: boolean) => void }
  | { kind: "prompt"; options: PromptOptions; resolve: (value: string | null) => void };

const DialogsContext = createContext<DialogsContextValue | null>(null);

/** Promise-based confirm/prompt modals, replacing window.confirm and window.prompt. */
export const DialogsProvider = ({ children }: PropsWithChildren) => {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setDialog({ kind: "confirm", options, resolve });
        setOpen(true);
      }),
    [],
  );

  const prompt = useCallback(
    (options: PromptOptions) =>
      new Promise<string | null>((resolve) => {
        setText(options.defaultValue ?? "");
        setDialog({ kind: "prompt", options, resolve });
        setOpen(true);
      }),
    [],
  );

  // Stable ref callback: React calls it when the input mounts, not on every render.
  const selectOnMount = useCallback((input: HTMLInputElement | null) => input?.select(), []);

  // Closing keeps the content until the fade-out ends (see TransitionProps.onExited).
  const close = (accepted: boolean) => {
    if (!dialog) return;
    if (dialog.kind === "confirm") dialog.resolve(accepted);
    else dialog.resolve(accepted ? text : null);
    setOpen(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    close(true);
  };

  const value = useMemo(() => ({ confirm, prompt }), [confirm, prompt]);
  const options = dialog?.options;
  const danger = dialog?.kind === "confirm" && dialog.options.danger;

  return (
    <DialogsContext.Provider value={value}>
      {children}

      <Dialog
        open={open}
        onClose={() => close(false)}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: { component: "form", onSubmit: handleSubmit },
          transition: { onExited: () => setDialog(null) },
        }}
      >
        <DialogTitle>{options?.title}</DialogTitle>

        <DialogContent>
          {dialog?.kind === "confirm" && dialog.options.message && (
            <DialogContentText>{dialog.options.message}</DialogContentText>
          )}

          {dialog?.kind === "prompt" && (
            <TextField
              autoFocus
              fullWidth
              size="small"
              margin="dense"
              label={dialog.options.label}
              value={text}
              onChange={(e) => setText(e.target.value)}
              // Selects the current name once, when the dialog opens, so typing replaces it.
              // Not on every focus: coming back to the window would select what was typed.
              inputRef={selectOnMount}
              slotProps={{ htmlInput: { maxLength: 200 } }}
            />
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => close(false)} sx={{ textTransform: "none" }}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            color={danger ? "error" : "primary"}
            autoFocus={dialog?.kind === "confirm"}
            disableElevation
            sx={{ textTransform: "none" }}
          >
            {options?.confirmLabel ?? "Confirmar"}
          </Button>
        </DialogActions>
      </Dialog>
    </DialogsContext.Provider>
  );
};

export const useDialogs = () => {
  const context = useContext(DialogsContext);
  if (!context) throw new Error("useDialogs must be used inside <DialogsProvider>.");
  return context;
};
