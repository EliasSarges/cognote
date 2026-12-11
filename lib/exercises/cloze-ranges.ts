/**
 * A cloze as the form edits it: the plain text, and which parts of it are hidden. Saved as text
 * with {{c::markers}}, which the user never sees.
 */

/** A hidden part of the text: [start, end) in characters. */
export type Gap = { start: number; end: number };

export type ClozeDraft = { text: string; gaps: Gap[] };

const MARKER = /\{\{c\d*::([\s\S]*?)\}\}/g;

/** Text with markers → plain text and the hidden ranges. */
export const parseCloze = (value: string): ClozeDraft => {
  let text = "";
  const gaps: Gap[] = [];
  let last = 0;
  for (const match of value.matchAll(MARKER)) {
    text += value.slice(last, match.index);
    gaps.push({ start: text.length, end: text.length + match[1].length });
    text += match[1];
    last = match.index + match[0].length;
  }
  text += value.slice(last);
  return { text, gaps };
};

/** Plain text and hidden ranges → text with markers. */
export const serializeCloze = ({ text, gaps }: ClozeDraft) => {
  let out = "";
  let last = 0;
  for (const gap of [...gaps].sort((a, b) => a.start - b.start)) {
    out += text.slice(last, gap.start) + "{{c::" + text.slice(gap.start, gap.end) + "}}";
    last = gap.end;
  }
  return out + text.slice(last);
};

/**
 * Moves the hidden ranges along with an edit of the text. Typing inside a hidden part grows it;
 * typing right before or after it doesn't; deleting it all removes it.
 */
export const shiftGaps = (gaps: Gap[], before: string, after: string): Gap[] => {
  let prefix = 0;
  const shortest = Math.min(before.length, after.length);
  while (prefix < shortest && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < shortest - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  )
    suffix++;

  const oldEnd = before.length - suffix;
  const newEnd = after.length - suffix;
  const delta = after.length - before.length;

  const moveStart = (pos: number) => (pos < prefix ? pos : pos >= oldEnd ? pos + delta : newEnd);
  const moveEnd = (pos: number) => (pos <= prefix ? pos : pos >= oldEnd ? pos + delta : prefix);

  return gaps
    .map((gap) => ({ start: moveStart(gap.start), end: moveEnd(gap.end) }))
    .filter((gap) => gap.end > gap.start);
};

/**
 * Hides a selection: trimmed of surrounding spaces, and replacing any hidden part it overlaps.
 * Returns the gaps unchanged when the selection is only spaces.
 */
export const hide = (draft: ClozeDraft, start: number, end: number): Gap[] => {
  while (start < end && /\s/.test(draft.text[start])) start++;
  while (end > start && /\s/.test(draft.text[end - 1])) end--;
  if (end <= start) return draft.gaps;

  const kept = draft.gaps.filter((gap) => gap.end <= start || gap.start >= end);
  return [...kept, { start, end }].sort((a, b) => a.start - b.start);
};

/** The hidden part the caret (or selection) is in, if any. */
export const gapAt = (gaps: Gap[], start: number, end: number) =>
  gaps.find((gap) => start >= gap.start && end <= gap.end && !(start === end && end === gap.start));
