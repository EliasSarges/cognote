"use client";

import { useState } from "react";
import { Box, Chip, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import {
  exerciseFields,
  exercisesApi,
  type DueExercise,
  type ExerciseInput,
  type Rating,
} from "@/lib/api/exercises-api";
import { formatInterval } from "@/lib/exercises/format-interval";
import { clozeGaps } from "@/lib/exercises/rich-text";
import type { Verdict } from "@/lib/exercises/grading";
import { ExerciseForm, toExerciseInput, TYPE_LABEL } from "@/components/exercises/exercise-form";
import { MONOSPACE, RichText } from "@/components/exercises/rich-text";

/** One answer of the session. */
export interface AnswerRecord {
  exercise: DueExercise;
  rating: Rating;
  /** When the exercise comes back, after this answer; none in free practice. */
  due?: string;
  verdict?: Verdict;
  response?: string;
  overridden?: boolean;
}

type Tone = "success" | "warning" | "error" | "info";

/** How the answer went: the check's verdict, or the rating given to a flashcard. */
const outcome = (record: AnswerRecord): { label: string; tone: Tone } => {
  if (record.overridden) return { label: "Contou como certa", tone: "warning" };
  if (record.verdict === "right") return { label: "Acertou", tone: "success" };
  if (record.verdict === "close") return { label: "Quase", tone: "warning" };
  if (record.verdict === "wrong") return { label: "Errou", tone: "error" };
  return {
    again: { label: "Errei", tone: "error" as const },
    hard: { label: "Difícil", tone: "warning" as const },
    good: { label: "Bom", tone: "success" as const },
    easy: { label: "Fácil", tone: "info" as const },
  }[record.rating];
};

/** The right answer in words; a cloze shows it in the text itself. */
const expectedAnswer = (exercise: DueExercise) => {
  switch (exercise.type) {
    case "multipleChoice":
      return exercise.choices?.[exercise.correctChoice ?? 0] ?? null;
    case "trueFalse":
      return exercise.isTrue ? "Verdadeira" : "Falsa";
    case "cloze":
      return null;
    default:
      return exercise.back;
  }
};

/** The explanation: types whose back is not the answer itself. */
const explanationOf = (exercise: DueExercise) =>
  exercise.type === "flashcard" || exercise.type === "typedAnswer" ? null : exercise.back;

interface SessionSummaryProps {
  answers: AnswerRecord[];
  onEdited: (id: number, updated: DueExercise) => void;
}

/** Every answer of the session, to look back at what was asked and fix an exercise. */
export const SessionSummary = ({ answers, onEdited }: SessionSummaryProps) => (
  <Stack component="section" aria-label="Respostas desta revisão" sx={{ gap: 1.5 }}>
    <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.5 }}>
      Suas respostas
    </Typography>
    {answers.map((record, i) => (
      <AnswerItem key={i} record={record} onEdited={onEdited} />
    ))}
  </Stack>
);

interface AnswerItemProps {
  record: AnswerRecord;
  onEdited: (id: number, updated: DueExercise) => void;
}

const AnswerItem = ({ record, onEdited }: AnswerItemProps) => {
  const { exercise } = record;
  const [editing, setEditing] = useState(false);
  const { label, tone } = outcome(record);
  const expected = expectedAnswer(exercise);
  const explanation = explanationOf(exercise);
  const asCode = exercise.exactMatch;
  const showResponse = record.response !== undefined && record.verdict !== "right";

  const save = async (input: ExerciseInput) => {
    const updated = await exercisesApi.update(exercise.id, input);
    onEdited(exercise.id, { ...exercise, ...exerciseFields(updated) });
    setEditing(false);
  };

  return (
    <Stack
      sx={{
        p: 2,
        gap: 1.25,
        border: 1,
        borderColor: "divider",
        borderLeft: 4,
        borderLeftColor: `${tone}.main`,
        borderRadius: 2,
        bgcolor: "background.paper",
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", gap: 1, minWidth: 0 }}>
        <Chip label={label} size="small" color={tone} variant="outlined" sx={{ fontWeight: 600 }} />
        <Typography variant="caption" color="text.secondary" noWrap sx={{ minWidth: 0 }}>
          {TYPE_LABEL[exercise.type]}
          {record.due && ` · volta em ${formatInterval(record.due)}`}
        </Typography>
        {!editing && (
          <Tooltip title="Editar exercício">
            <IconButton
              size="small"
              aria-label="Editar exercício"
              onClick={() => setEditing(true)}
              sx={{ ml: "auto", my: -0.5 }}
            >
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {editing ? (
        <ExerciseForm
          initial={toExerciseInput(exercise)}
          submitLabel="Salvar"
          onSubmit={save}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <RichText
            text={exercise.front}
            sx={{ fontWeight: "medium" }}
            renderGap={
              exercise.type === "cloze"
                ? (index, inCode) => (
                    <Box
                      component="span"
                      sx={{
                        fontWeight: 700,
                        color: inCode ? "#9FD5A3" : "success.dark",
                        borderBottom: 2,
                        borderColor: inCode ? "#9FD5A3" : "success.light",
                      }}
                    >
                      {clozeGaps(exercise.front)[index]}
                    </Box>
                  )
                : undefined
            }
          />

          {showResponse && (
            <AnswerLine label="Sua resposta" tone="error" text={record.response!} asCode={asCode} />
          )}
          {expected && (
            <AnswerLine
              label={showResponse ? "Resposta certa" : "Resposta"}
              tone={showResponse ? "success" : undefined}
              text={expected}
              asCode={asCode}
            />
          )}
          {explanation && <RichText text={explanation} variant="body2" color="text.secondary" />}
        </>
      )}
    </Stack>
  );
};

interface AnswerLineProps {
  label: string;
  text: string;
  tone?: "success" | "error";
  asCode: boolean;
}

const AnswerLine = ({ label, text, tone, asCode }: AnswerLineProps) => (
  <Stack direction="row" sx={{ gap: 1, alignItems: "baseline", flexWrap: "wrap" }}>
    <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
      {label}:
    </Typography>
    <Box sx={{ minWidth: 0, flex: 1, color: tone ? `${tone}.dark` : "text.primary" }}>
      {asCode ? (
        <Typography
          variant="body2"
          sx={{ fontFamily: MONOSPACE, whiteSpace: "pre-wrap", fontWeight: 600 }}
        >
          {text || "(em branco)"}
        </Typography>
      ) : (
        <RichText text={text || "(em branco)"} variant="body2" sx={{ fontWeight: 600 }} />
      )}
    </Box>
  </Stack>
);
