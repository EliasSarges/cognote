"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Box,
  Button,
  Drawer,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ShuffleRoundedIcon from "@mui/icons-material/ShuffleRounded";
import {
  exercisesApi,
  type CardState,
  type Exercise,
  type ExerciseInput,
} from "@/lib/api/exercises-api";
import { clozeGaps } from "@/lib/exercises/rich-text";
import { formatInterval, isDue } from "@/lib/exercises/format-interval";
import { useDialogs } from "@/components/dialogs/dialogs-provider";
import { useNotes } from "@/components/notes/notes-provider";
import { useReview } from "@/components/review/review-provider";
import { ExerciseForm, toExerciseInput, TYPE_LABEL } from "./exercise-form";
import { RichText } from "./rich-text";
import { palette } from "@/app/palette";
import { clearExerciseDraft, useExerciseDraft } from "@/lib/exercises/exercise-draft";
import { useExercisesPanel } from "./exercises-panel-state";

const STATE_LABEL: Record<CardState, string> = {
  learning: "Aprendendo",
  review: "Revisão",
  relearning: "Reaprendendo",
};

/**
 * "Exercícios desta nota": the open note's flashcards. A column beside the editor on desktop,
 * a sheet from the bottom on small screens.
 */
export const ExercisesPanel = () => {
  const { open, setOpen, isDesktop } = useExercisesPanel();
  const { slug } = useParams<{ slug: string }>();
  const noteId = Number(slug);

  // The sheet belongs to the note it was opened on: leaving the note closes it.
  useEffect(() => {
    if (isDesktop) return;
    return () => setOpen(false);
  }, [noteId, isDesktop, setOpen]);

  if (isDesktop) {
    if (!open) return null;
    return (
      <Stack
        component="aside"
        aria-label="Exercícios desta nota"
        sx={{
          width: "22rem",
          flexShrink: 0,
          borderLeft: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
          overflowY: "auto",
        }}
      >
        <PanelContent noteId={noteId} onClose={() => setOpen(false)} />
      </Stack>
    );
  }

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={() => setOpen(false)}
      slotProps={{
        paper: {
          "aria-label": "Exercícios desta nota",
          sx: {
            maxHeight: "85dvh",
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            bgcolor: "background.paper",
            // Clears the home indicator on phones with no home button.
            pb: "env(safe-area-inset-bottom)",
          },
        },
      }}
    >
      <PanelContent noteId={noteId} onClose={() => setOpen(false)} />
    </Drawer>
  );
};

const PanelContent = ({ noteId, onClose }: { noteId: number; onClose: () => void }) => {
  const { items, revision } = useNotes();
  const isFolder = items.find((item) => item.id === noteId)?.kind === "folder";

  return (
    <>
      <Stack direction="row" sx={{ alignItems: "center", px: 2, py: 1.5, gap: 1 }}>
        <Typography sx={{ fontWeight: "bold" }}>Exercícios desta nota</Typography>
        <Tooltip title="Fechar">
          <IconButton size="small" sx={{ ml: "auto" }} onClick={onClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      {isFolder ? (
        <Typography color="text.secondary" sx={{ px: 2 }}>
          Pastas não têm exercícios; abra uma nota.
        </Typography>
      ) : (
        // key: a different note (or a refresh) starts from a clean list.
        <NoteExercises key={`${noteId}:${revision}`} noteId={noteId} />
      )}
    </>
  );
};

const NoteExercises = ({ noteId }: { noteId: number }) => {
  const { refreshDueCount } = useReview();
  const dialogs = useDialogs();
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  // A draft started from the note (a cloze from selected text) opens in the form.
  const draft = useExerciseDraft();
  const noteDraft = draft?.noteId === noteId ? draft : null;
  const showForm = creating || noteDraft !== null;

  const closeForm = () => {
    setCreating(false);
    if (noteDraft) clearExerciseDraft();
  };

  const load = useCallback(async () => {
    try {
      setExercises(await exercisesApi.listByNote(noteId));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível carregar os exercícios.");
    }
  }, [noteId]);

  useEffect(() => {
    // Initial load; state is set only after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const create = async (input: ExerciseInput) => {
    const created = await exercisesApi.create(noteId, input);
    setExercises((list) => [...(list ?? []), created]);
    closeForm();
    void refreshDueCount();
  };

  const update = async (id: number, input: ExerciseInput) => {
    const updated = await exercisesApi.update(id, input);
    setExercises((list) => list?.map((e) => (e.id === id ? updated : e)) ?? null);
    setEditingId(null);
  };

  const remove = async (exercise: Exercise) => {
    const confirmed = await dialogs.confirm({
      title: "Apagar exercício?",
      message: "O exercício e o histórico de revisões dele serão apagados.",
      confirmLabel: "Apagar",
      danger: true,
    });
    if (!confirmed) return;

    await exercisesApi.remove(exercise.id);
    setExercises((list) => list?.filter((e) => e.id !== exercise.id) ?? null);
    void refreshDueCount();
  };

  if (error)
    return (
      <Typography color="error" sx={{ px: 2 }}>
        {error}
      </Typography>
    );

  if (!exercises)
    return (
      <Stack sx={{ px: 2, gap: 1 }}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} variant="rounded" height={72} />
        ))}
      </Stack>
    );

  const dueCount = exercises.filter((e) => isDue(e.due)).length;

  return (
    <Stack sx={{ px: 2, pb: 2, gap: 1.5 }}>
      {exercises.length > 0 && (
        <Stack direction="row" sx={{ gap: 1 }}>
          {dueCount > 0 && (
            <Button
              component={Link}
              href={`/review?note=${noteId}`}
              variant="contained"
              startIcon={<PlayArrowRoundedIcon />}
              sx={PANEL_BUTTON}
            >
              Revisar ({dueCount})
            </Button>
          )}
          {/* Any time, due or not; the schedule stays as it is. */}
          <Tooltip title="Exercícios sorteados desta nota, sem mudar a agenda de revisão">
            <Button
              component={Link}
              href={`/review?note=${noteId}&mode=practice`}
              variant="outlined"
              startIcon={<ShuffleRoundedIcon />}
              sx={PANEL_BUTTON}
            >
              Treino livre
            </Button>
          </Tooltip>
        </Stack>
      )}

      {showForm ? (
        <Box sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 2 }}>
          <ExerciseForm
            // A new draft starts a fresh form.
            key={noteDraft?.id ?? "new"}
            initial={noteDraft?.input}
            submitLabel="Adicionar"
            onSubmit={create}
            onCancel={closeForm}
          />
        </Box>
      ) : (
        <Button
          variant="outlined"
          startIcon={<AddIcon />}
          onClick={() => setCreating(true)}
          sx={{ textTransform: "none", fontWeight: 600 }}
        >
          Criar exercício
        </Button>
      )}

      {exercises.length === 0 && !showForm && (
        <Typography color="text.secondary" variant="body2" sx={{ textAlign: "center", mt: 1 }}>
          Nenhum exercício ainda. Crie perguntas sobre o que você quer fixar desta nota.
        </Typography>
      )}

      {exercises.map((exercise) =>
        editingId === exercise.id ? (
          <Box
            key={exercise.id}
            sx={{ p: 1.5, border: 1, borderColor: "primary.main", borderRadius: 2 }}
          >
            <ExerciseForm
              initial={toExerciseInput(exercise)}
              submitLabel="Salvar"
              onSubmit={(input) => update(exercise.id, input)}
              onCancel={() => setEditingId(null)}
            />
          </Box>
        ) : (
          <ExerciseItem
            key={exercise.id}
            exercise={exercise}
            onEdit={() => setEditingId(exercise.id)}
            onRemove={() => void remove(exercise)}
          />
        ),
      )}
    </Stack>
  );
};

interface ExerciseItemProps {
  exercise: Exercise;
  onEdit: () => void;
  onRemove: () => void;
}

const ExerciseItem = ({ exercise, onEdit, onRemove }: ExerciseItemProps) => {
  const interval = formatInterval(exercise.due);

  return (
    <Stack
      sx={{
        p: 1.5,
        gap: 0.5,
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.default",
        "&:hover .exercise-actions": { opacity: 1 },
      }}
    >
      <Clamped>
        <RichText
          text={exercise.front}
          wrapCode
          sx={{ fontWeight: "medium" }}
          renderGap={
            exercise.type === "cloze"
              ? (index, inCode) => (
                  <GapPreview answer={clozeGaps(exercise.front)[index]} inCode={inCode} />
                )
              : undefined
          }
        />
      </Clamped>
      <ExerciseAnswer exercise={exercise} />

      <Stack direction="row" sx={{ alignItems: "center", mt: 0.5 }}>
        <Typography variant="caption" color="text.secondary">
          {TYPE_LABEL[exercise.type]} · {STATE_LABEL[exercise.state]} ·{" "}
          {interval === "agora" ? "para revisar" : `revisa em ${interval}`}
        </Typography>

        <Stack
          className="exercise-actions"
          direction="row"
          sx={{
            ml: "auto",
            opacity: 0,
            // Touch screens have no hover to reveal them.
            "@media (hover: none)": { opacity: 1 },
            transition: "opacity 120ms",
            "&:focus-within": { opacity: 1 },
          }}
        >
          <Tooltip title="Editar">
            <IconButton size="small" onClick={onEdit}>
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Apagar">
            <IconButton size="small" onClick={onRemove}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
    </Stack>
  );
};

/** The answer, in a line or two: what makes the exercise right. */
const ExerciseAnswer = ({ exercise }: { exercise: Exercise }) => {
  const answer =
    exercise.type === "multipleChoice"
      ? `✓ ${exercise.choices?.[exercise.correctChoice ?? 0] ?? ""}`
      : exercise.type === "trueFalse"
        ? exercise.isTrue
          ? "Verdadeira"
          : "Falsa"
        : exercise.back;
  if (!answer) return null;

  return (
    <Clamped lines={2} variant="body2">
      <RichText text={answer} variant="body2" color="text.secondary" wrapCode />
    </Clamped>
  );
};

/** A gap shown with its answer; on a dark code block, in a light tone that reads there. */
const GapPreview = ({ answer, inCode }: { answer: string; inCode: boolean }) => (
  <Box
    component="span"
    sx={{
      color: inCode ? palette.accentSoft : "primary.dark",
      borderBottom: 2,
      borderColor: inCode ? palette.accentSoft : "primary.light",
      fontWeight: 600,
    }}
  >
    {answer}
  </Box>
);

/** The panel's side-by-side buttons: one line each, sharing the width. */
const PANEL_BUTTON = {
  flex: 1,
  minWidth: 0,
  whiteSpace: "nowrap",
  textTransform: "none",
  fontWeight: 600,
} as const;

/**
 * Cuts long content (code blocks included) at a few lines. The limit is counted in lines of
 * the content's own type size, and a cut fades out instead of slicing a line in half.
 */
const Clamped = ({
  children,
  lines = 6,
  variant = "body1",
}: {
  children: React.ReactNode;
  lines?: number;
  variant?: "body1" | "body2";
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    // Fires on observe and whenever the box or its content changes size.
    const observer = new ResizeObserver(() => setCut(box.scrollHeight > box.clientHeight + 1));
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <Typography
      ref={ref}
      component="div"
      variant={variant}
      sx={{
        maxHeight: `${lines}lh`,
        overflow: "hidden",
        ...(cut && {
          maskImage: "linear-gradient(to bottom, #000 calc(100% - 1.5lh), transparent)",
        }),
      }}
    >
      {children}
    </Typography>
  );
};
