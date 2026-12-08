"use client";

import { useState } from "react";
import { Button, Stack, TextField } from "@mui/material";

/** Same limit as the server. */
const MAX_LENGTH = 2000;

interface ExerciseFormProps {
  initialFront?: string;
  initialBack?: string;
  submitLabel: string;
  onSubmit: (front: string, back: string) => Promise<void>;
  onCancel: () => void;
}

/** Front and back of a flashcard; used to create and to edit. Ctrl+Enter submits, Esc cancels. */
export const ExerciseForm = ({
  initialFront = "",
  initialBack = "",
  submitLabel,
  onSubmit,
  onCancel,
}: ExerciseFormProps) => {
  const [front, setFront] = useState(initialFront);
  const [back, setBack] = useState(initialBack);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = front.trim() !== "" && back.trim() !== "" && !saving;

  const submit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit(front, back);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void submit();
    } else if (e.key === "Escape") {
      onCancel();
    }
  };

  return (
    <Stack sx={{ gap: 1.5 }} onKeyDown={onKeyDown}>
      <TextField
        label="Frente (pergunta)"
        value={front}
        onChange={(e) => setFront(e.target.value)}
        multiline
        minRows={2}
        autoFocus
        size="small"
        slotProps={{ htmlInput: { maxLength: MAX_LENGTH } }}
      />
      <TextField
        label="Verso (resposta)"
        value={back}
        onChange={(e) => setBack(e.target.value)}
        multiline
        minRows={2}
        size="small"
        error={error !== null}
        helperText={error ?? "Ctrl + Enter para salvar"}
        slotProps={{ htmlInput: { maxLength: MAX_LENGTH } }}
      />
      <Stack direction="row" sx={{ gap: 1, justifyContent: "flex-end" }}>
        <Button size="small" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
        <Button
          size="small"
          variant="contained"
          onClick={() => void submit()}
          disabled={!canSubmit}
        >
          {submitLabel}
        </Button>
      </Stack>
    </Stack>
  );
};
