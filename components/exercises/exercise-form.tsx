"use client";

import { useRef, useState } from "react";
import {
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  IconButton,
  Radio,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import type { ExerciseInput, ExerciseType } from "@/lib/api/exercises-api";
import { clozeGaps, hasCode } from "@/lib/exercises/rich-text";
import { MONOSPACE } from "./rich-text";

/** Same limits as the server. */
const MAX_LENGTH = 2000;
const MAX_SHORT = 1000;
const MIN_CHOICES = 2;
const MAX_CHOICES = 6;

export const TYPE_LABEL: Record<ExerciseType, string> = {
  flashcard: "Flashcard",
  cloze: "Lacuna",
  multipleChoice: "Múltipla escolha",
  trueFalse: "V ou F",
  typedAnswer: "Digitada",
};

const TYPES = Object.keys(TYPE_LABEL) as ExerciseType[];

/** What each type asks for in its main field. */
const FRONT_LABEL: Record<ExerciseType, string> = {
  flashcard: "Frente (pergunta)",
  cloze: "Texto com lacunas",
  multipleChoice: "Pergunta",
  trueFalse: "Afirmação",
  typedAnswer: "Pergunta",
};

interface ExerciseFormProps {
  initial?: Partial<ExerciseInput>;
  submitLabel: string;
  onSubmit: (input: ExerciseInput) => Promise<void>;
  onCancel: () => void;
}

/**
 * Creates or edits an exercise of any type; switching type keeps what was written in the main
 * field. Ctrl+Enter submits, Esc cancels. Text fields take ``` code blocks ``` and `inline code`.
 */
export const ExerciseForm = ({ initial, submitLabel, onSubmit, onCancel }: ExerciseFormProps) => {
  const [type, setType] = useState<ExerciseType>(initial?.type ?? "flashcard");
  const [front, setFront] = useState(initial?.front ?? "");
  const [back, setBack] = useState(initial?.back ?? "");
  const [choices, setChoices] = useState<string[]>(
    initial?.choices?.length ? initial.choices : ["", ""],
  );
  const [correctChoice, setCorrectChoice] = useState<number | null>(initial?.correctChoice ?? null);
  const [isTrue, setIsTrue] = useState<boolean | null>(initial?.isTrue ?? null);
  const [accepted, setAccepted] = useState((initial?.acceptedAnswers ?? []).join("\n"));
  const [exactMatch, setExactMatch] = useState(initial?.exactMatch ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const frontRef = useRef<HTMLTextAreaElement>(null);

  const filledChoices = choices.filter((c) => c.trim() !== "").length;
  const ready =
    front.trim() !== "" &&
    {
      flashcard: back.trim() !== "",
      cloze: clozeGaps(front).length > 0,
      multipleChoice: filledChoices >= MIN_CHOICES && correctChoice !== null,
      trueFalse: isTrue !== null,
      typedAnswer: back.trim() !== "",
    }[type];
  const canSubmit = ready && !saving;

  const input = (): ExerciseInput => {
    const base = { type, front, back: back.trim() === "" ? null : back };
    switch (type) {
      case "multipleChoice": {
        // Blank choices are dropped; the right one's index has to follow.
        const kept = choices.map((text, i) => ({ text, i })).filter((c) => c.text.trim() !== "");
        return {
          ...base,
          choices: kept.map((c) => c.text),
          correctChoice: kept.findIndex((c) => c.i === correctChoice),
        };
      }
      case "trueFalse":
        return { ...base, isTrue: isTrue ?? undefined };
      case "typedAnswer":
        return {
          ...base,
          acceptedAnswers: accepted.split("\n").filter((a) => a.trim() !== ""),
          exactMatch,
        };
      default:
        return base;
    }
  };

  const submit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit(input());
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

  /** Wraps the selected text of the main field in a gap; with nothing selected, adds an empty one. */
  const markGap = () => {
    const field = frontRef.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    const selected = front.slice(start, end);
    setFront(front.slice(0, start) + `{{c::${selected}}}` + front.slice(end));

    // Keep the gap's content selected (or the caret inside an empty one) to keep typing.
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + 5, start + 5 + selected.length);
    });
  };

  const explanation = (
    <TextField
      label="Explicação (opcional)"
      helperText="Aparece depois da resposta."
      value={back}
      onChange={(e) => setBack(e.target.value)}
      multiline
      minRows={1}
      size="small"
      slotProps={{ htmlInput: { maxLength: MAX_LENGTH, style: codeFont(back) } }}
    />
  );

  return (
    <Stack sx={{ gap: 1.5 }} onKeyDown={onKeyDown}>
      <Stack
        direction="row"
        role="radiogroup"
        aria-label="Tipo de exercício"
        sx={{ flexWrap: "wrap", gap: 0.75 }}
      >
        {TYPES.map((t) => (
          <Chip
            key={t}
            role="radio"
            aria-checked={t === type}
            label={TYPE_LABEL[t]}
            size="small"
            color={t === type ? "primary" : "default"}
            variant={t === type ? "filled" : "outlined"}
            onClick={() => setType(t)}
          />
        ))}
      </Stack>

      <Stack sx={{ gap: 0.5 }}>
        <TextField
          label={FRONT_LABEL[type]}
          value={front}
          onChange={(e) => setFront(e.target.value)}
          multiline
          minRows={type === "cloze" ? 3 : 2}
          autoFocus
          size="small"
          inputRef={frontRef}
          placeholder={type === "cloze" ? "Em Python, {{c::len}}(xs) conta os itens." : undefined}
          slotProps={{ htmlInput: { maxLength: MAX_LENGTH, style: codeFont(front) } }}
        />
        {type === "cloze" && (
          <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
            <Button size="small" onMouseDown={(e) => e.preventDefault()} onClick={markGap}>
              Marcar lacuna
            </Button>
            <Typography variant="caption" color="text.secondary">
              {clozeGaps(front).length === 0
                ? "Selecione o trecho a esconder."
                : `${clozeGaps(front).length} ${clozeGaps(front).length === 1 ? "lacuna" : "lacunas"}`}
            </Typography>
          </Stack>
        )}
      </Stack>

      {type === "flashcard" && (
        <TextField
          label="Verso (resposta)"
          value={back}
          onChange={(e) => setBack(e.target.value)}
          multiline
          minRows={2}
          size="small"
          slotProps={{ htmlInput: { maxLength: MAX_LENGTH, style: codeFont(back) } }}
        />
      )}

      {type === "multipleChoice" && (
        <Stack sx={{ gap: 0.75 }}>
          <Typography variant="caption" color="text.secondary">
            Alternativas; marque a certa.
          </Typography>
          {choices.map((choice, i) => (
            <Stack key={i} direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
              <Radio
                size="small"
                checked={correctChoice === i}
                onChange={() => setCorrectChoice(i)}
                slotProps={{ input: { "aria-label": `Alternativa ${i + 1} é a certa` } }}
                sx={{ p: 0.5 }}
              />
              <TextField
                value={choice}
                onChange={(e) =>
                  setChoices((list) => list.map((c, j) => (j === i ? e.target.value : c)))
                }
                placeholder={`Alternativa ${i + 1}`}
                size="small"
                multiline
                fullWidth
                slotProps={{ htmlInput: { maxLength: MAX_SHORT, style: codeFont(choice) } }}
              />
              {choices.length > MIN_CHOICES && (
                <Tooltip title="Remover">
                  <IconButton
                    size="small"
                    aria-label={`Remover alternativa ${i + 1}`}
                    onClick={() => {
                      setChoices((list) => list.filter((_, j) => j !== i));
                      setCorrectChoice((c) => (c === i ? null : c !== null && c > i ? c - 1 : c));
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          ))}
          {choices.length < MAX_CHOICES && (
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => setChoices((list) => [...list, ""])}
              sx={{ alignSelf: "flex-start" }}
            >
              Alternativa
            </Button>
          )}
        </Stack>
      )}

      {type === "trueFalse" && (
        <ToggleButtonGroup
          exclusive
          size="small"
          value={isTrue}
          onChange={(_, value: boolean | null) => value !== null && setIsTrue(value)}
          aria-label="A afirmação é"
          sx={{ "& .MuiToggleButton-root": { flex: 1, textTransform: "none" } }}
        >
          <ToggleButton value={true} color="success">
            Verdadeira
          </ToggleButton>
          <ToggleButton value={false} color="error">
            Falsa
          </ToggleButton>
        </ToggleButtonGroup>
      )}

      {type === "typedAnswer" && (
        <>
          <TextField
            label="Resposta"
            value={back}
            onChange={(e) => setBack(e.target.value)}
            multiline
            size="small"
            slotProps={{
              htmlInput: {
                maxLength: MAX_SHORT,
                style: exactMatch ? { fontFamily: MONOSPACE } : codeFont(back),
              },
            }}
          />
          <TextField
            label="Outras respostas aceitas (opcional)"
            helperText="Uma por linha."
            value={accepted}
            onChange={(e) => setAccepted(e.target.value)}
            multiline
            size="small"
            slotProps={{ htmlInput: { style: exactMatch ? { fontFamily: MONOSPACE } : undefined } }}
          />
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={exactMatch}
                onChange={(e) => setExactMatch(e.target.checked)}
              />
            }
            label={
              <Typography variant="body2">
                Comparar como código
                <Typography component="span" variant="caption" color="text.secondary">
                  {" "}
                  · exato, ignora só espaços
                </Typography>
              </Typography>
            }
          />
        </>
      )}

      {type !== "flashcard" && type !== "typedAnswer" && explanation}

      <Typography variant="caption" color={error ? "error" : "text.secondary"}>
        {error ?? "``` para blocos de código, `assim` no meio do texto · Ctrl + Enter salva"}
      </Typography>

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

/** Code is easier to write (and indent) in a monospace font. */
const codeFont = (value: string) => (hasCode(value) ? { fontFamily: MONOSPACE } : undefined);
