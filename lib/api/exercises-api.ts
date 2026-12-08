import { request, send } from "./client";

export type ExerciseType = "flashcard";

/** Where the card is in the FSRS cycle. */
export type CardState = "learning" | "review" | "relearning";

/** The four answers in a lesson: Errei, Difícil, Bom, Fácil. */
export type Rating = "again" | "hard" | "good" | "easy";

export const RATINGS: readonly Rating[] = ["again", "hard", "good", "easy"];

export type Exercise = {
  id: number;
  noteId: number;
  type: ExerciseType;
  front: string;
  back: string;
  state: CardState;
  due: string;
  reps: number;
  lapses: number;
};

/** An exercise in the review queue, with when it comes back for each answer. */
export type DueExercise = {
  id: number;
  noteId: number;
  noteTitle: string;
  type: ExerciseType;
  front: string;
  back: string;
  state: CardState;
  due: string;
  nextDue: Record<Rating, string>;
};

export const exercisesApi = {
  listByNote: (noteId: number) => request<Exercise[]>(`/notes/${noteId}/exercises`),

  create: (noteId: number, front: string, back: string) =>
    request<Exercise>(`/notes/${noteId}/exercises`, send("POST", { front, back })),

  update: (id: number, front: string, back: string) =>
    request<Exercise>(`/exercises/${id}`, send("PUT", { front, back })),

  remove: (id: number) => request<void>(`/exercises/${id}`, send("DELETE")),

  /** The review queue, most overdue first; only one note's exercises when `noteId` is given. */
  due: (noteId?: number) =>
    request<DueExercise[]>(noteId === undefined ? "/reviews/due" : `/reviews/due?noteId=${noteId}`),

  dueCount: () => request<{ count: number }>("/reviews/due/count"),

  review: (id: number, rating: Rating) =>
    request<Exercise>(`/exercises/${id}/review`, send("POST", { rating })),
};
