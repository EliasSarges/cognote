/**
 * Exercise text format: plain text, with ``` code blocks ```, `inline code`, and, in cloze
 * exercises, gaps marked {{c::answer}} (Anki's marker, so plain {{ }} in code is left alone).
 */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "gap"; index: number; inCode: boolean };

export type Block =
  { kind: "paragraph"; parts: Inline[] } | { kind: "code"; language: string; parts: Inline[] };

const GAP = /\{\{c\d*::([\s\S]*?)\}\}/g;

/** The answer of each gap, in order. */
export const clozeGaps = (text: string) => [...text.matchAll(GAP)].map((m) => m[1].trim());

/** Swaps each gap for a placeholder that no formatting below can split. */
const GAP_TOKEN = /\u0000(\d+)\u0000/g;

const splitGaps = (text: string, inCode: boolean, kind: "text" | "code"): Inline[] => {
  const parts: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(GAP_TOKEN)) {
    if (match.index > last) parts.push({ kind, text: text.slice(last, match.index) });
    parts.push({ kind: "gap", index: Number(match[1]), inCode });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ kind, text: text.slice(last) });
  return parts;
};

const parseInline = (text: string): Inline[] =>
  text
    .split(/(`[^`\n]+`)/)
    .filter((piece) => piece !== "")
    .flatMap((piece) =>
      piece.startsWith("`") && piece.endsWith("`") && piece.length > 1
        ? splitGaps(piece.slice(1, -1), true, "code")
        : splitGaps(piece, false, "text"),
    );

/** Splits a text into paragraphs and code blocks; gaps become `gap` parts when `cloze` is set. */
export const parseRichText = (text: string, cloze = false): Block[] => {
  let gapIndex = 0;
  const source = cloze ? text.replace(GAP, () => `\u0000${gapIndex++}\u0000`) : text;

  const blocks: Block[] = [];
  const fence = /^```([\w+#.-]*)[^\n]*\n([\s\S]*?)\n?^```[ \t]*$/gm;
  let last = 0;

  const pushText = (chunk: string) => {
    const trimmed = chunk.replace(/^\n+|\n+$/g, "");
    if (trimmed !== "") blocks.push({ kind: "paragraph", parts: parseInline(trimmed) });
  };

  for (const match of source.matchAll(fence)) {
    pushText(source.slice(last, match.index));
    blocks.push({ kind: "code", language: match[1], parts: splitGaps(match[2], true, "code") });
    last = match.index + match[0].length;
  }
  pushText(source.slice(last));
  return blocks;
};

/** Whether a text has code in it, so editors can switch to a monospace font. */
export const hasCode = (text: string) => /```|`[^`\n]+`/.test(text);
