"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Box,
  Button,
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import {
  exercisesApi,
  exerciseFields,
  type DueExercise,
  type ExerciseInput,
  type Rating,
} from "@/lib/api/exercises-api";
import { ExerciseForm, toExerciseInput } from "@/components/exercises/exercise-form";
import { formatInterval } from "@/lib/exercises/format-interval";
import { useReview } from "./review-provider";
import { ExerciseCard, type AnswerDetail } from "./exercise-cards";
import { SessionSummary, type AnswerRecord } from "./session-summary";

/**
 * The review session: asks each due exercise the way its type asks it and records the answer.
 * `?note=<id>` limits the session to one note's exercises. `?mode=practice` is free practice:
 * random exercises, due or not, whose answers are not recorded (the schedule stays as it is).
 */
export const Lesson = () => {
  const params = useSearchParams();
  const noteParam = params.get("note");
  const noteId = noteParam ? Number(noteParam) : undefined;
  const practice = params.get("mode") === "practice";
  const { refreshDueCount } = useReview();

  const [queue, setQueue] = useState<DueExercise[] | null>(null);
  const [index, setIndex] = useState(0);
  // Every answer of the session, in order, for the summary at the end.
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [editing, setEditing] = useState(false);
  // Bumped after an edit, so the card starts over with the new content.
  const [version, setVersion] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Soonest return of a card answered in this session that is still in short steps (minutes).
  const [comingBack, setComingBack] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setQueue(await (practice ? exercisesApi.practice(noteId) : exercisesApi.due(noteId)));
      setIndex(0);
      setComingBack(null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível carregar a revisão.");
    }
  }, [noteId, practice]);

  useEffect(() => {
    // Initial load; state is set only after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const current = queue?.[index];
  const finished = queue !== null && current === undefined;

  const answer = useCallback(
    async (rating: Rating, detail?: AnswerDetail) => {
      if (!current || submitting) return;
      setSubmitting(true);
      try {
        if (practice) {
          // Practice leaves the schedule alone: the answer only goes to the summary.
          setAnswers((list) => [...list, { exercise: current, rating, ...detail }]);
          setIndex((i) => i + 1);
          return;
        }
        const result = await exercisesApi.review(current.id, rating);
        setAnswers((list) => [...list, { exercise: current, rating, due: result.due, ...detail }]);
        if (result.state !== "review")
          setComingBack((soonest) =>
            soonest === null || new Date(result.due) < new Date(soonest) ? result.due : soonest,
          );
        setIndex((i) => i + 1);
        void refreshDueCount();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Não foi possível registrar a resposta.");
      } finally {
        setSubmitting(false);
      }
    },
    [current, submitting, practice, refreshDueCount],
  );

  /** Saves an edit of the current exercise; it is asked again from the start. */
  const saveEdit = async (input: ExerciseInput) => {
    if (!current) return;
    const updated = await exercisesApi.update(current.id, input);
    setQueue(
      (list) =>
        list?.map((e, i) => (i === index ? { ...e, ...exerciseFields(updated) } : e)) ?? null,
    );
    setEditing(false);
    setVersion((v) => v + 1);
  };

  /** An edit made in the summary updates every answer of that exercise. */
  const editAnswered = (id: number, updated: DueExercise) =>
    setAnswers((list) => list.map((a) => (a.exercise.id === id ? { ...a, exercise: updated } : a)));

  // Out of cards, but some come back in minutes: fetch the queue again when the first one is due.
  useEffect(() => {
    if (!finished || comingBack === null) return;
    const wait = Math.max(0, new Date(comingBack).getTime() - Date.now()) + 500;
    const timer = setTimeout(() => void load(), wait);
    return () => clearTimeout(timer);
  }, [finished, comingBack, load]);

  const closeHref = noteId === undefined ? "/" : `/content/${noteId}`;
  const total = queue?.length ?? 0;

  return (
    <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
      {/* Three columns; the middle one is as wide as the card, so the progress sits right
          above it. Phones drop the title and give the bar the row. */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr auto", md: "1fr minmax(0, 640px) 1fr" },
          alignItems: "center",
          columnGap: { xs: 1.5, md: 4 },
          px: 2,
          py: 1.5,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Typography sx={{ display: { xs: "none", md: "block" }, fontWeight: "bold" }} noWrap>
          {practice
            ? noteId === undefined
              ? "Treino livre"
              : "Treino livre da nota"
            : noteId === undefined
              ? "Revisão"
              : "Revisão da nota"}
        </Typography>

        <Stack direction="row" sx={{ alignItems: "center", gap: 1.5, minWidth: 0 }}>
          {queue !== null && total > 0 && (
            <>
              <LinearProgress
                variant="determinate"
                aria-label="Progresso da revisão"
                value={(Math.min(index, total) / total) * 100}
                sx={{
                  flexGrow: 1,
                  height: 8,
                  borderRadius: 4,
                  bgcolor: "action.hover",
                  "& .MuiLinearProgress-bar": { borderRadius: 4 },
                }}
              />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", minWidth: 44 }}
              >
                {finished ? `${total} de ${total}` : `${index + 1} de ${total}`}
              </Typography>
            </>
          )}
        </Stack>

        <Tooltip title="Sair da revisão">
          <IconButton
            component={Link}
            href={closeHref}
            size="small"
            aria-label="Sair da revisão"
            sx={{ justifySelf: "end" }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Stack
        sx={{
          flexGrow: 1,
          minHeight: 0,
          overflowY: "auto",
          alignItems: "center",
          justifyContent: "safe center",
          p: { xs: 2, md: 4 },
        }}
      >
        {error ? (
          <Stack sx={{ alignItems: "center", gap: 2 }}>
            <Typography color="error">{error}</Typography>
            <Button variant="outlined" onClick={() => void load()}>
              Tentar de novo
            </Button>
          </Stack>
        ) : queue === null ? (
          <LessonSkeleton />
        ) : current && editing ? (
          <Stack
            sx={{
              width: "100%",
              maxWidth: 640,
              p: { xs: 2, sm: 3 },
              gap: 2,
              border: 1,
              borderColor: "divider",
              borderRadius: 3,
              bgcolor: "background.paper",
            }}
          >
            <Typography sx={{ fontWeight: "bold" }}>Editar exercício</Typography>
            <ExerciseForm
              initial={toExerciseInput(current)}
              submitLabel="Salvar e responder"
              onSubmit={saveEdit}
              onCancel={() => setEditing(false)}
            />
          </Stack>
        ) : current ? (
          <ExerciseCard
            // Every card starts fresh, even when the same exercise comes back or is edited.
            key={`${index}:${current.id}:${version}`}
            exercise={current}
            submitting={submitting}
            onAnswer={(rating, detail) => void answer(rating, detail)}
            showIntervals={!practice}
            onEdit={() => setEditing(true)}
          />
        ) : (
          <Finished
            answers={answers}
            comingBack={comingBack}
            closeHref={closeHref}
            practice={practice}
            onReload={() => {
              // A new practice round starts a new summary; a review keeps adding to it.
              if (practice) setAnswers([]);
              void load();
            }}
            onEdited={editAnswered}
          />
        )}
      </Stack>
    </Stack>
  );
};

interface FinishedProps {
  answers: AnswerRecord[];
  practice: boolean;
  comingBack: string | null;
  closeHref: string;
  onReload: () => void;
  onEdited: (id: number, updated: DueExercise) => void;
}

const Finished = ({
  answers,
  practice,
  comingBack,
  closeHref,
  onReload,
  onEdited,
}: FinishedProps) => (
  <Stack sx={{ width: "100%", maxWidth: 640, gap: 4 }}>
    <Stack sx={{ alignItems: "center", gap: 1.5, textAlign: "center" }}>
      <Typography variant="h5" sx={{ fontWeight: "bold" }}>
        {practice
          ? answers.length > 0
            ? "Treino concluído"
            : "Nada para treinar"
          : answers.length > 0
            ? "Revisão concluída"
            : "Nada para revisar agora"}
      </Typography>

      <Typography color="text.secondary">
        {answers.length > 0
          ? scoreLine(answers)
          : practice
            ? "Crie exercícios no painel de uma nota para poder treinar."
            : "Crie exercícios no painel de uma nota, ou volte quando houver cards vencidos."}
      </Typography>

      {practice && answers.length > 0 && (
        <Typography color="text.secondary">
          Treino livre não muda quando os exercícios voltam para revisão.
        </Typography>
      )}

      {comingBack && (
        <Typography color="text.secondary">
          Cards em aprendizado voltam em {formatInterval(comingBack)}; esta tela continua sozinha.
        </Typography>
      )}

      <Stack direction="row" sx={{ gap: 1, mt: 1 }}>
        <Button component={Link} href={closeHref} variant="contained">
          Voltar às notas
        </Button>
        <Button variant="outlined" onClick={onReload}>
          {practice ? "Novo treino" : "Verificar de novo"}
        </Button>
      </Stack>
    </Stack>

    {answers.length > 0 && <SessionSummary answers={answers} onEdited={onEdited} />}
  </Stack>
);

/** "5 respostas: 3 certas, 1 quase, 1 errada." Flashcards count by the rating given. */
const scoreLine = (answers: AnswerRecord[]) => {
  const right = answers.filter((a) => a.rating === "good" || a.rating === "easy").length;
  const close = answers.filter((a) => a.rating === "hard").length;
  const wrong = answers.filter((a) => a.rating === "again").length;
  const parts = [
    right && `${right} ${right === 1 ? "certa" : "certas"}`,
    close && `${close} com dificuldade`,
    wrong && `${wrong} ${wrong === 1 ? "errada" : "erradas"}`,
  ].filter(Boolean);
  return `${answers.length} ${answers.length === 1 ? "resposta" : "respostas"}: ${parts.join(", ")}.`;
};

export const LessonSkeleton = () => (
  <Stack sx={{ width: "100%", maxWidth: 640, gap: 3 }}>
    <Skeleton variant="rounded" height={240} />
    <Skeleton variant="rounded" height={44} />
  </Stack>
);
