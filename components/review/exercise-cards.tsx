"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { SxProps, Theme } from "@mui/material/styles";
import Link from "next/link";
import {
  Box,
  Button,
  Divider,
  IconButton,
  InputBase,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { RATINGS, type DueExercise, type Rating } from "@/lib/api/exercises-api";
import { formatInterval } from "@/lib/exercises/format-interval";
import { combine, gradeTyped, VERDICT_RATING, type Verdict } from "@/lib/exercises/grading";
import { clozeGaps, parseRichText } from "@/lib/exercises/rich-text";
import { MONOSPACE, RichText } from "@/components/exercises/rich-text";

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

const VERDICT_COLOR: Record<Verdict, "success" | "warning" | "error"> = {
  right: "success",
  close: "warning",
  wrong: "error",
};

/** What was answered, for the end-of-session summary. */
export interface AnswerDetail {
  verdict?: Verdict;
  /** What the user chose or typed. */
  response?: string;
  /** Counted as right with "Eu acertei" after the check said wrong. */
  overridden?: boolean;
}

export interface ExerciseCardProps {
  exercise: DueExercise;
  submitting: boolean;
  onAnswer: (rating: Rating, detail?: AnswerDetail) => void;
  onEdit: () => void;
  /** Show when each answer brings the exercise back; off in free practice, which records nothing. */
  showIntervals?: boolean;
}

/** Opens the exercise for editing; every card's menu offers it. */
const EditContext = createContext<() => void>(() => {});

/** One exercise in a lesson, asked the way its type asks it. */
export const ExerciseCard = (props: ExerciseCardProps) => (
  <EditContext.Provider value={props.onEdit}>
    {props.exercise.type === "cloze" ? (
      <ClozeCard {...props} />
    ) : props.exercise.type === "multipleChoice" ? (
      <MultipleChoiceCard {...props} />
    ) : props.exercise.type === "trueFalse" ? (
      <TrueFalseCard {...props} />
    ) : props.exercise.type === "typedAnswer" ? (
      <TypedAnswerCard {...props} />
    ) : (
      <FlashcardCard {...props} />
    )}
  </EditContext.Provider>
);

// Flashcard: show the answer, then the user rates how well they remembered.

const FlashcardCard = ({
  exercise,
  submitting,
  onAnswer,
  showIntervals = true,
}: ExerciseCardProps) => {
  const [revealed, setRevealed] = useState(false);

  // Space or Enter shows the answer; 1 to 4 answer it.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || inMenu(e)) return;
      if (!revealed && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        onAnswer(RATINGS[Number(e.key) - 1]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revealed, onAnswer]);

  return (
    <CardLayout
      exercise={exercise}
      body={
        revealed &&
        exercise.back && (
          <>
            <Divider />
            <RichText text={exercise.back} sx={{ fontSize: "1.1rem" }} />
          </>
        )
      }
      footer={
        revealed ? (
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
                  {showIntervals && formatInterval(exercise.nextDue[rating])}
                  <KeyHint>{showIntervals ? ` · ${i + 1}` : i + 1}</KeyHint>
                </Typography>
              </Button>
            ))}
          </Stack>
        ) : (
          <PrimaryButton onClick={() => setRevealed(true)} hint="espaço">
            Mostrar resposta
          </PrimaryButton>
        )
      }
    />
  );
};

// Multiple choice: pick one; the right one is shown either way.

const MultipleChoiceCard = ({ exercise, submitting, onAnswer }: ExerciseCardProps) => {
  const choices = exercise.choices ?? [];
  const correct = exercise.correctChoice ?? 0;
  // Shuffled so the position isn't what is remembered; seeded, so it stays put while answering.
  const [order] = useState(() => shuffle(choices.length, `${exercise.id}:${exercise.due}`));
  const [picked, setPicked] = useState<number | null>(null);
  const verdict: Verdict | null = picked === null ? null : picked === correct ? "right" : "wrong";

  useKeys((key) => {
    const n = Number(key);
    if (picked === null && n >= 1 && n <= order.length) setPicked(order[n - 1]);
  });

  return (
    <CardLayout
      exercise={exercise}
      body={
        <Stack sx={{ gap: 1 }}>
          {order.map((choice, position) => {
            const state =
              picked === null
                ? null
                : choice === correct
                  ? "right"
                  : choice === picked
                    ? "wrong"
                    : "other";
            return (
              <Button
                key={choice}
                variant="outlined"
                color={state === "right" ? "success" : state === "wrong" ? "error" : "inherit"}
                onClick={() => picked === null && setPicked(choice)}
                aria-pressed={picked === choice}
                sx={{
                  justifyContent: "flex-start",
                  textAlign: "left",
                  textTransform: "none",
                  gap: 1.5,
                  py: 1,
                  borderColor: state === null || state === "other" ? "divider" : undefined,
                  bgcolor:
                    state === "right"
                      ? "rgba(46, 125, 50, 0.08)"
                      : state === "wrong"
                        ? "rgba(211, 47, 47, 0.08)"
                        : undefined,
                  opacity: state === "other" ? 0.6 : 1,
                  // Already answered: the buttons only show the result.
                  pointerEvents: picked === null ? undefined : "none",
                }}
              >
                <ChoiceKey>{position + 1}</ChoiceKey>
                <RichText text={choices[choice]} sx={{ flex: 1, minWidth: 0 }} />
                {state === "right" && <CheckRoundedIcon fontSize="small" />}
                {state === "wrong" && <CloseRoundedIcon fontSize="small" />}
              </Button>
            );
          })}
        </Stack>
      }
      footer={
        verdict && (
          <Feedback
            verdict={verdict}
            explanation={exercise.back}
            submitting={submitting}
            onContinue={() =>
              onAnswer(VERDICT_RATING[verdict], { verdict, response: choices[picked ?? 0] })
            }
          />
        )
      }
    />
  );
};

// True or false: judge the statement.

const TrueFalseCard = ({ exercise, submitting, onAnswer }: ExerciseCardProps) => {
  const [picked, setPicked] = useState<boolean | null>(null);
  const verdict: Verdict | null =
    picked === null ? null : picked === exercise.isTrue ? "right" : "wrong";

  useKeys((key) => {
    if (picked !== null) return;
    if (key === "v" || key === "1") setPicked(true);
    if (key === "f" || key === "2") setPicked(false);
  });

  const option = (value: boolean, label: string, hint: string) => {
    const isAnswer = value === exercise.isTrue;
    const state = picked === null ? null : isAnswer ? "right" : picked === value ? "wrong" : null;
    return (
      <Button
        variant="outlined"
        color={state === "right" ? "success" : state === "wrong" ? "error" : "inherit"}
        onClick={() => picked === null && setPicked(value)}
        aria-pressed={picked === value}
        sx={{
          flex: 1,
          py: 1.5,
          textTransform: "none",
          fontWeight: 600,
          fontSize: "1rem",
          borderColor: state === null ? "divider" : undefined,
          pointerEvents: picked === null ? undefined : "none",
          opacity: picked !== null && state === null ? 0.6 : 1,
        }}
      >
        {label}
        <KeyHint sx={{ ml: 1, color: "text.secondary" }}>{hint}</KeyHint>
      </Button>
    );
  };

  return (
    <CardLayout
      exercise={exercise}
      label="Verdadeiro ou falso?"
      body={
        <Stack direction="row" sx={{ gap: 1.5 }}>
          {option(true, "Verdadeiro", "V")}
          {option(false, "Falso", "F")}
        </Stack>
      }
      footer={
        verdict && (
          <Feedback
            verdict={verdict}
            message={
              verdict === "wrong"
                ? `A afirmação é ${exercise.isTrue ? "verdadeira" : "falsa"}.`
                : undefined
            }
            explanation={exercise.back}
            submitting={submitting}
            onContinue={() =>
              onAnswer(VERDICT_RATING[verdict], {
                verdict,
                response: picked ? "Verdadeiro" : "Falso",
              })
            }
          />
        )
      }
    />
  );
};

// Typed answer: write it out; small typos are forgiven unless it is compared as code.

const TypedAnswerCard = ({ exercise, submitting, onAnswer }: ExerciseCardProps) => {
  const [typed, setTyped] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const answer = exercise.back ?? "";
  const accepted = [answer, ...(exercise.acceptedAnswers ?? [])];

  const check = () => {
    if (typed.trim() === "") return;
    setVerdict(gradeTyped(typed, accepted, exercise.exactMatch));
  };

  return (
    <CardLayout
      exercise={exercise}
      body={
        <TextField
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            // Enter checks; Shift+Enter breaks the line (code can span lines).
            if (e.key === "Enter" && !e.shiftKey && verdict === null) {
              e.preventDefault();
              check();
            }
          }}
          placeholder="Sua resposta"
          autoFocus
          multiline
          fullWidth
          color={verdict ? VERDICT_COLOR[verdict] : "primary"}
          focused={verdict ? true : undefined}
          slotProps={{
            htmlInput: {
              readOnly: verdict !== null,
              "aria-label": "Sua resposta",
              autoCapitalize: "off",
              autoCorrect: "off",
              spellCheck: false,
              style: exercise.exactMatch ? { fontFamily: MONOSPACE } : undefined,
            },
          }}
        />
      }
      footer={
        verdict ? (
          <Feedback
            verdict={verdict}
            expected={verdict === "right" ? undefined : answer}
            asCode={exercise.exactMatch}
            submitting={submitting}
            onContinue={() => onAnswer(VERDICT_RATING[verdict], { verdict, response: typed })}
            onOverride={
              verdict === "wrong"
                ? () => onAnswer("hard", { verdict, response: typed, overridden: true })
                : undefined
            }
          />
        ) : (
          <PrimaryButton onClick={check} disabled={typed.trim() === ""} hint="enter">
            Verificar
          </PrimaryButton>
        )
      }
    />
  );
};

// Cloze: fill each gap in the text.

const ClozeCard = ({ exercise, submitting, onAnswer }: ExerciseCardProps) => {
  const gaps = clozeGaps(exercise.front);
  const [values, setValues] = useState<string[]>(() => gaps.map(() => ""));
  const [verdicts, setVerdicts] = useState<Verdict[] | null>(null);
  // Gaps in code are compared as code, the rest as text.
  const inCode = parseRichText(exercise.front, true)
    .flatMap((block) => block.parts)
    .flatMap((part) => (part.kind === "gap" ? [part] : []))
    .sort((a, b) => a.index - b.index)
    .map((gap) => gap.inCode);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const verdict = verdicts && combine(verdicts);

  const check = () => {
    if (values.every((v) => v.trim() === "")) return;
    setVerdicts(gaps.map((gap, i) => gradeTyped(values[i], [gap], inCode[i] ?? false)));
  };

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  const renderGap = (index: number, code: boolean) => {
    const result = verdicts?.[index];
    const answer = gaps[index];
    const width = `${Math.min(Math.max(answer.length, 4), 40) + 2}ch`;

    return (
      <>
        <InputBase
          inputRef={(el: HTMLInputElement | null) => {
            inputs.current[index] = el;
          }}
          value={values[index]}
          onChange={(e) =>
            setValues((list) => list.map((v, i) => (i === index ? e.target.value : v)))
          }
          onKeyDown={(e) => {
            if (e.key !== "Enter" || verdicts) return;
            e.preventDefault();
            // Enter moves on to the next gap, and checks from the last one.
            const next = inputs.current[index + 1];
            if (next) next.focus();
            else check();
          }}
          readOnly={verdicts !== null}
          inputProps={{
            "aria-label": `Lacuna ${index + 1}`,
            autoCapitalize: "off",
            autoCorrect: "off",
            spellCheck: false,
          }}
          sx={{
            width,
            maxWidth: "100%",
            mx: 0.25,
            px: 0.75,
            font: "inherit",
            fontFamily: code ? MONOSPACE : "inherit",
            color: code ? "inherit" : "text.primary",
            verticalAlign: "baseline",
            borderBottom: 2,
            borderColor: result
              ? `${VERDICT_COLOR[result]}.main`
              : code
                ? "#F1E9DD"
                : "primary.main",
            bgcolor: code ? "rgba(255, 255, 255, 0.08)" : "action.hover",
            borderRadius: "4px 4px 0 0",
            "& input": { p: 0, height: "auto", textAlign: "center" },
          }}
        />
        {result && result !== "right" && (
          <Box
            component="span"
            sx={{
              color: code ? "#9FD5A3" : "success.dark",
              fontWeight: 600,
              fontFamily: code ? MONOSPACE : "inherit",
            }}
          >
            {" "}
            {answer}
          </Box>
        )}
      </>
    );
  };

  return (
    <CardLayout
      exercise={exercise}
      label="Complete as lacunas"
      front={
        <RichText
          text={exercise.front}
          renderGap={renderGap}
          sx={{ fontSize: "1.25rem", lineHeight: 1.9 }}
        />
      }
      footer={
        verdict ? (
          <Feedback
            verdict={verdict}
            message={verdict === "wrong" ? "As respostas certas estão em verde." : undefined}
            explanation={exercise.back}
            submitting={submitting}
            onContinue={() =>
              onAnswer(VERDICT_RATING[verdict], { verdict, response: values.join(" · ") })
            }
            onOverride={
              verdict === "wrong"
                ? () =>
                    onAnswer("hard", { verdict, response: values.join(" · "), overridden: true })
                : undefined
            }
          />
        ) : (
          <PrimaryButton
            onClick={check}
            disabled={values.every((v) => v.trim() === "")}
            hint="enter"
          >
            Verificar
          </PrimaryButton>
        )
      }
    />
  );
};

// Shared pieces.

interface CardLayoutProps {
  exercise: DueExercise;
  /** A line above the question saying how to answer. */
  label?: string;
  /** Replaces the plain question (the cloze draws its inputs in it). */
  front?: ReactNode;
  body?: ReactNode;
  footer?: ReactNode;
}

const CardLayout = ({ exercise, label, front, body, footer }: CardLayoutProps) => (
  <Stack sx={{ width: "100%", maxWidth: 640, gap: 3 }}>
    <Stack
      sx={{
        p: { xs: 2.5, sm: 4 },
        gap: 2,
        minHeight: 240,
        border: 1,
        borderColor: "divider",
        borderRadius: 3,
        bgcolor: "background.paper",
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", gap: 1, mt: -1, mr: -1 }}>
        <Typography
          component={Link}
          href={`/content/${exercise.noteId}`}
          variant="caption"
          sx={{
            color: "text.secondary",
            textDecoration: "none",
            "&:hover": { textDecoration: "underline" },
          }}
        >
          {exercise.noteTitle}
          {label && ` · ${label}`}
        </Typography>
        <CardMenu noteId={exercise.noteId} />
      </Stack>

      {front ?? (
        <RichText text={exercise.front} sx={{ fontSize: "1.4rem", fontWeight: "medium" }} />
      )}

      {body}
    </Stack>

    {footer}
  </Stack>
);

/** Fix the exercise mid-session (a typo, a bad choice) or go to its note. */
const CardMenu = ({ noteId }: { noteId: number }) => {
  const onEdit = useContext(EditContext);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  return (
    <>
      <Tooltip title="Mais ações">
        <IconButton
          size="small"
          aria-label="Mais ações do exercício"
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{ ml: "auto", color: "text.secondary" }}
        >
          <MoreHorizIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem
          onClick={() => {
            setAnchor(null);
            onEdit();
          }}
        >
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Editar exercício</ListItemText>
        </MenuItem>
        <MenuItem component={Link} href={`/content/${noteId}`} onClick={() => setAnchor(null)}>
          <ListItemIcon>
            <OpenInNewRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Abrir nota</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
};

interface FeedbackProps {
  verdict: Verdict;
  message?: string;
  /** The right answer, shown when the typed one wasn't exactly it. */
  expected?: string;
  asCode?: boolean;
  explanation?: string | null;
  submitting: boolean;
  onContinue: () => void;
  /** "I was right": the answer counts, as hard, when the check was too strict. */
  onOverride?: () => void;
}

const FEEDBACK_TITLE: Record<Verdict, string> = {
  right: "Correto!",
  close: "Quase! Confira a grafia.",
  wrong: "Não foi dessa vez.",
};

/** The result of an answer and the way on; Enter continues. */
const Feedback = ({
  verdict,
  message,
  expected,
  asCode,
  explanation,
  submitting,
  onContinue,
  onOverride,
}: FeedbackProps) => {
  useKeys((key) => {
    if (key === "Enter" && !submitting) onContinue();
  });

  const color = VERDICT_COLOR[verdict];

  return (
    <Stack
      role="status"
      sx={{
        gap: 1.5,
        p: 2,
        borderRadius: 3,
        border: 1,
        borderColor: `${color}.main`,
        bgcolor: `${color}.main`,
        backgroundImage: "linear-gradient(rgba(255,255,255,0.88), rgba(255,255,255,0.88))",
      }}
    >
      <Typography sx={{ fontWeight: 700, color: `${color}.dark` }}>
        {FEEDBACK_TITLE[verdict]}
      </Typography>
      {message && <Typography>{message}</Typography>}
      {expected && (
        <Stack sx={{ gap: 0.5 }}>
          <Typography variant="body2" color="text.secondary">
            Resposta:
          </Typography>
          <RichText text={asCode ? "```\n" + expected + "\n```" : expected} />
        </Stack>
      )}
      {explanation && <RichText text={explanation} variant="body2" color="text.secondary" />}

      <Stack direction="row" sx={{ gap: 1, alignItems: "center" }}>
        {onOverride && (
          <Button
            size="small"
            color="inherit"
            disabled={submitting}
            onClick={onOverride}
            sx={{ textTransform: "none", color: "text.secondary" }}
          >
            Eu acertei
          </Button>
        )}
        <Box sx={{ flex: 1 }} />
        <Button
          variant="contained"
          color={color}
          disableElevation
          disabled={submitting}
          onClick={onContinue}
          sx={{ textTransform: "none", fontWeight: 600, px: 3 }}
        >
          Continuar
        </Button>
      </Stack>
    </Stack>
  );
};

interface PrimaryButtonProps {
  children: ReactNode;
  hint: string;
  disabled?: boolean;
  onClick: () => void;
}

const PrimaryButton = ({ children, hint, disabled, onClick }: PrimaryButtonProps) => (
  <Button
    variant="contained"
    size="large"
    disableElevation
    disabled={disabled}
    onClick={onClick}
    sx={{ position: "relative", textTransform: "none", fontWeight: 600, py: 1.25 }}
  >
    {children}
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
      {hint}
    </KeyHint>
  </Button>
);

const ChoiceKey = ({ children }: { children: ReactNode }) => (
  <Box
    component="span"
    sx={{
      flexShrink: 0,
      width: 24,
      height: 24,
      display: "grid",
      placeItems: "center",
      borderRadius: 1,
      border: 1,
      borderColor: "divider",
      fontSize: "0.75rem",
      color: "text.secondary",
      "@media (hover: none)": { display: "none" },
    }}
  >
    {children}
  </Box>
);

/** A keyboard shortcut next to its button; hidden on touch screens, where there is no keyboard. */
export const KeyHint = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Typography
    component="span"
    variant="caption"
    sx={[{ "@media (hover: none)": { display: "none" } }, ...(Array.isArray(sx) ? sx : [sx])]}
  >
    {children}
  </Typography>
);

/** Keys pressed in an open menu belong to the menu, not to the card. */
const inMenu = (e: KeyboardEvent) => (e.target as HTMLElement).closest?.('[role="menu"]') != null;

/** Window key presses, except while typing in a field or with a modifier held. */
const useKeys = (onKey: (key: string) => void) => {
  const handler = useRef(onKey);
  useEffect(() => {
    handler.current = onKey;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || inMenu(e)) return;
      const target = e.target as HTMLElement;
      if (e.key !== "Enter" && (target.isContentEditable || /INPUT|TEXTAREA/.test(target.tagName)))
        return;
      handler.current(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
};

/** Indexes 0..n-1 in an order that depends only on the seed. */
const shuffle = (n: number, seed: string) => {
  let state = [...seed].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
  const random = () => {
    state = (Math.imul(state, 1103515245) + 12345) | 0;
    return ((state >>> 8) & 0xffff) / 0x10000;
  };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
};
