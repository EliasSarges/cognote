import { request, send } from "./client";

export type ExerciseType = "flashcard" | "cloze" | "multipleChoice" | "trueFalse" | "typedAnswer";

/**
 * What the user writes for an exercise; each type reads only its own fields.
 * `front`: question, statement, or text with gaps marked {{c::like this}}.
 * `back`: answer (flashcard, typed answer) or optional explanation (the other types).
 */
export type ExerciseInput = {
  type: ExerciseType;
  front: string;
  back: string | null;
  choices?: string[];
  correctChoice?: number;
  isTrue?: boolean;
  acceptedAnswers?: string[];
  /** Typed answer: compare as code (exact, only spacing ignored). */
  exactMatch?: boolean;
};

/** The fields of an exercise as the server sends them back. */
export type ExerciseFields = {
  type: ExerciseType;
  front: string;
  back: string | null;
  choices: string[] | null;
  correctChoice: number | null;
  isTrue: boolean | null;
  acceptedAnswers: string[] | null;
  exactMatch: boolean;
};

/** Where the card is in the FSRS cycle. */
export type CardState = "learning" | "review" | "relearning";

/** The four answers in a lesson: Errei, Difícil, Bom, Fácil. */
export type Rating = "again" | "hard" | "good" | "easy";

export const RATINGS: readonly Rating[] = ["again", "hard", "good", "easy"];

export type Exercise = ExerciseFields & {
  id: number;
  noteId: number;
  state: CardState;
  due: string;
  reps: number;
  lapses: number;
};

/** An exercise in the review queue, with when it comes back for each answer. */
export type DueExercise = ExerciseFields & {
  id: number;
  noteId: number;
  noteTitle: string;
  state: CardState;
  due: string;
  nextDue: Record<Rating, string>;
};

/** The fields that make up an exercise's content, e.g. to merge an update into a queue item. */
export const exerciseFields = ({
  type,
  front,
  back,
  choices,
  correctChoice,
  isTrue,
  acceptedAnswers,
  exactMatch,
}: ExerciseFields): ExerciseFields => ({
  type,
  front,
  back,
  choices,
  correctChoice,
  isTrue,
  acceptedAnswers,
  exactMatch,
});

export const exercisesApi = {
  listByNote: (noteId: number) => request<Exercise[]>(`/notes/${noteId}/exercises`),

  create: (noteId: number, input: ExerciseInput) =>
    request<Exercise>(`/notes/${noteId}/exercises`, send("POST", input)),

  update: (id: number, input: ExerciseInput) =>
    request<Exercise>(`/exercises/${id}`, send("PUT", input)),

  remove: (id: number) => request<void>(`/exercises/${id}`, send("DELETE")),

  /** The review queue, most overdue first; only one note's exercises when `noteId` is given. */
  due: (noteId?: number) =>
    request<DueExercise[]>(noteId === undefined ? "/reviews/due" : `/reviews/due?noteId=${noteId}`),

  /** Free practice: random exercises, due or not; answers to them are not recorded. */
  practice: (noteId?: number) =>
    request<DueExercise[]>(
      noteId === undefined ? "/reviews/practice" : `/reviews/practice?noteId=${noteId}`,
    ),

  dueCount: () => request<{ count: number }>("/reviews/due/count"),

  review: (id: number, rating: Rating) =>
    request<Exercise>(`/exercises/${id}/review`, send("POST", { rating })),
};
