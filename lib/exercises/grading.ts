import type { Rating } from "@/lib/api/exercises-api";

/** How an answer compares to what was expected. "close": right, with a small typo. */
export type Verdict = "right" | "close" | "wrong";

/** The FSRS answer each verdict records: a typo still counts, but as harder. */
export const VERDICT_RATING: Record<Verdict, Rating> = {
  right: "good",
  close: "hard",
  wrong: "again",
};

const stripAccents = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "");

/** Natural language: case, accents, spacing and a final period don't matter. */
const normalizeText = (text: string) =>
  stripAccents(text)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.;,!?]+$/, "")
    .trim();

/**
 * Code: every character counts except spacing; `x=1` and `x = 1` are the same, `X=1` is not.
 * Spaces between two words stay (one), since `return x` is not `returnx`.
 */
const normalizeCode = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .replace(/ ?([^\p{L}\p{N}_ ]) ?/gu, "$1")
    .trim();

/** Typos forgiven for a word of this length: none for short ones, where one letter is another word. */
const tolerance = (length: number) => (length <= 3 ? 0 : length <= 7 ? 1 : 2);

/** Edits (insert, delete, replace, swap two neighbors) to turn one text into the other. */
const distance = (a: string, b: string) => {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
};

/**
 * Compares a typed answer to every accepted one.
 * @param asCode Compare as code: exact, only spacing ignored, no typos forgiven.
 */
export const gradeTyped = (typed: string, accepted: string[], asCode: boolean): Verdict => {
  if (asCode) {
    const answer = normalizeCode(typed);
    return accepted.some((a) => normalizeCode(a) === answer) ? "right" : "wrong";
  }

  const answer = normalizeText(typed);
  if (answer === "") return "wrong";

  let best: Verdict = "wrong";
  for (const candidate of accepted.map(normalizeText)) {
    if (candidate === answer) return "right";
    if (distance(candidate, answer) <= tolerance(candidate.length)) best = "close";
  }
  return best;
};

/** The worst of several verdicts: a cloze is only right when every gap is. */
export const combine = (verdicts: Verdict[]): Verdict =>
  verdicts.includes("wrong") ? "wrong" : verdicts.includes("close") ? "close" : "right";
