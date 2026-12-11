"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { SxProps, Theme } from "@mui/material/styles";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Box,
  Button,
  Divider,
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { exercisesApi, RATINGS, type DueExercise, type Rating } from "@/lib/api/exercises-api";
import { formatInterval } from "@/lib/exercises/format-interval";
import { useReview } from "./review-provider";

const RATING_LABEL: Record<Rating, string> = {
  again: "Errei",
  hard: "Difícil",
  good: "Bom",
  easy: "Fácil",
};

const RATING_COLOR: Record<Rating, "error" | "warning" | "success" | "info"> = {
  again: "error",
  hard: "warning",
  good: "success",
  easy: "info",
};

/**
 * The review session: shows each due card's front, reveals the back, and records the answer.
 * `?note=<id>` limits the session to one note's exercises.
 */
export const Lesson = () => {
  const noteParam = useSearchParams().get("note");
  const noteId = noteParam ? Number(noteParam) : undefined;
  const { refreshDueCount } = useReview();

  const [queue, setQueue] = useState<DueExercise[] | null>(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answered, setAnswered] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Soonest return of a card answered in this session that is still in short steps (minutes).
  const [comingBack, setComingBack] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setQueue(await exercisesApi.due(noteId));
      setIndex(0);
      setRevealed(false);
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
        setRevealed(false);
        void refreshDueCount();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Não foi possível registrar a resposta.");
      } finally {
        setSubmitting(false);
      }
    },
    [current, submitting, refreshDueCount],
  );

  // Space or Enter shows the answer; 1 to 4 answer it.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!current || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!revealed && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        void answer(RATINGS[Number(e.key) - 1]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current, revealed, answer]);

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
          <Card
            exercise={current}
            revealed={revealed}
            submitting={submitting}
            onReveal={() => setRevealed(true)}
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

interface CardProps {
  exercise: DueExercise;
  revealed: boolean;
  submitting: boolean;
  onReveal: () => void;
  onAnswer: (rating: Rating) => void;
}

const Card = ({ exercise, revealed, submitting, onReveal, onAnswer }: CardProps) => (
  <Stack sx={{ width: "100%", maxWidth: 640, gap: 3 }}>
    <Stack
      sx={{
        p: 4,
        gap: 2,
        minHeight: 240,
        border: 1,
        borderColor: "divider",
        borderRadius: 3,
        bgcolor: "background.paper",
      }}
    >
      <Typography
        component={Link}
        href={`/content/${exercise.noteId}`}
        variant="caption"
        sx={{
          alignSelf: "flex-start",
          color: "text.secondary",
          textDecoration: "none",
          "&:hover": { textDecoration: "underline" },
        }}
      >
        {exercise.noteTitle}
      </Typography>

      <Typography sx={{ fontSize: "1.4rem", fontWeight: "medium", whiteSpace: "pre-wrap" }}>
        {exercise.front}
      </Typography>

      {revealed && (
        <>
          <Divider />
          <Typography sx={{ fontSize: "1.1rem", whiteSpace: "pre-wrap" }}>
            {exercise.back}
          </Typography>
        </>
      )}
    </Stack>

    {revealed ? (
      <Stack direction="row" sx={{ gap: { xs: 1, sm: 1.5 } }}>
        {RATINGS.map((rating, i) => (
          <Button
            key={rating}
            variant="outlined"
            color={RATING_COLOR[rating]}
            disabled={submitting}
            onClick={() => onAnswer(rating)}
            sx={{
              flex: 1,
              minWidth: 0,
              flexDirection: "column",
              py: { xs: 1.25, sm: 1 },
              px: 0.5,
              gap: 0.25,
              textTransform: "none",
            }}
          >
            <Typography sx={{ fontWeight: "bold" }}>{RATING_LABEL[rating]}</Typography>
            <Typography variant="caption" color="text.secondary">
              {formatInterval(exercise.nextDue[rating])}
              <KeyHint> · {i + 1}</KeyHint>
            </Typography>
          </Button>
        ))}
      </Stack>
    ) : (
      <Button
        variant="contained"
        size="large"
        disableElevation
        onClick={onReveal}
        sx={{ position: "relative", textTransform: "none", fontWeight: 600, py: 1.25 }}
      >
        Mostrar resposta
        {/* Pinned to the edge, so it never pulls the label off center. */}
        <KeyHint
          sx={{
            position: "absolute",
            right: 12,
            px: 0.75,
            borderRadius: 1,
            border: 1,
            borderColor: "rgba(255, 255, 255, 0.45)",
            lineHeight: "18px",
            opacity: 0.9,
          }}
        >
          espaço
        </KeyHint>
      </Button>
    )}
  </Stack>
);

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

/** A keyboard shortcut next to its button; hidden on touch screens, where there is no keyboard. */
const KeyHint = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Typography
    component="span"
    variant="caption"
    sx={[{ "@media (hover: none)": { display: "none" } }, ...(Array.isArray(sx) ? sx : [sx])]}
  >
    {children}
  </Typography>
);
