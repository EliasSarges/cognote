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
import { exercisesApi, type DueExercise, type Rating } from "@/lib/api/exercises-api";
import { formatInterval } from "@/lib/exercises/format-interval";
import { useReview } from "./review-provider";
import { ExerciseCard } from "./exercise-cards";

/**
 * The review session: asks each due exercise the way its type asks it and records the answer.
 * `?note=<id>` limits the session to one note's exercises.
 */
export const Lesson = () => {
  const noteParam = useSearchParams().get("note");
  const noteId = noteParam ? Number(noteParam) : undefined;
  const { refreshDueCount } = useReview();

  const [queue, setQueue] = useState<DueExercise[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Soonest return of a card answered in this session that is still in short steps (minutes).
  const [comingBack, setComingBack] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setQueue(await exercisesApi.due(noteId));
      setIndex(0);
      setComingBack(null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível carregar a revisão.");
    }
  }, [noteId]);

  useEffect(() => {
    // Initial load; state is set only after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const current = queue?.[index];
  const finished = queue !== null && current === undefined;

  const answer = useCallback(
    async (rating: Rating) => {
      if (!current || submitting) return;
      setSubmitting(true);
      try {
        const result = await exercisesApi.review(current.id, rating);
        setAnswered((n) => n + 1);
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
    [current, submitting, refreshDueCount],
  );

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
          {noteId === undefined ? "Revisão" : "Revisão da nota"}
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
        sx={{ flexGrow: 1, alignItems: "center", justifyContent: "center", p: { xs: 2, md: 4 } }}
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
        ) : current ? (
          <ExerciseCard
            // Every card starts fresh, even when the same exercise comes back.
            key={`${index}:${current.id}`}
            exercise={current}
            submitting={submitting}
            onAnswer={(rating) => void answer(rating)}
          />
        ) : (
          <Finished
            answered={answered}
            comingBack={comingBack}
            closeHref={closeHref}
            onReload={() => void load()}
          />
        )}
      </Stack>
    </Stack>
  );
};

interface FinishedProps {
  answered: number;
  comingBack: string | null;
  closeHref: string;
  onReload: () => void;
}

const Finished = ({ answered, comingBack, closeHref, onReload }: FinishedProps) => (
  <Stack sx={{ alignItems: "center", gap: 1.5, textAlign: "center", maxWidth: 420 }}>
    <Typography variant="h5" sx={{ fontWeight: "bold" }}>
      {answered > 0 ? "Revisão concluída" : "Nada para revisar agora"}
    </Typography>

    <Typography color="text.secondary">
      {answered > 0
        ? `Você respondeu ${answered} ${answered === 1 ? "card" : "cards"}.`
        : "Crie exercícios no painel de uma nota, ou volte quando houver cards vencidos."}
    </Typography>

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
        Verificar de novo
      </Button>
    </Stack>
  </Stack>
);

export const LessonSkeleton = () => (
  <Stack sx={{ width: "100%", maxWidth: 640, gap: 3 }}>
    <Skeleton variant="rounded" height={240} />
    <Skeleton variant="rounded" height={44} />
  </Stack>
);
