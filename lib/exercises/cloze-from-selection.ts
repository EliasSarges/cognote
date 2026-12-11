/** The bits of a ProseMirror node this module reads (the package is not a direct dependency). */
type PMNode = {
  type: { name: string };
  isText: boolean;
  text?: string | null;
  marks: readonly { type: { name: string } }[];
  content: { size: number };
  forEach: (fn: (child: PMNode, offset: number) => void) => void;
};

type ResolvedPos = { parent: PMNode; parentOffset: number };

const OPEN = "{{c::";
const CLOSE = "}}";

/**
 * A cloze text from a selection inside one block: the whole block, with the selection as the gap.
 * Inline code keeps its backticks and code blocks become ``` blocks, so gaps in code are graded
 * as code. Null when the selection is empty or crosses blocks.
 */
export const clozeFromSelection = (
  $from: ResolvedPos,
  $to: ResolvedPos,
  codeLanguage?: string,
): string | null => {
  const block = $from.parent;
  if (block !== $to.parent || $from.parentOffset === $to.parentOffset) return null;

  const text = serialize(block, $from.parentOffset, $to.parentOffset);
  if (block.type.name !== "codeBlock") return text;

  const language = codeLanguage && codeLanguage !== "text" ? codeLanguage : "";
  return "```" + language + "\n" + text + "\n```";
};

/** The block's text with the gap markers at `start` and `end` (offsets inside the block). */
const serialize = (block: PMNode, start: number, end: number) => {
  let out = "";
  let inCode = false;

  const mark = (position: number) => {
    if (position === start) out += OPEN;
    if (position === end) out += CLOSE;
  };

  block.forEach((child, offset) => {
    const isCode = child.isText && child.marks.some((m) => m.type.name === "code");
    if (isCode !== inCode) {
      out += "`";
      inCode = isCode;
    }

    if (child.isText) {
      const value = child.text ?? "";
      for (let i = 0; i < value.length; i++) {
        mark(offset + i);
        out += value[i];
      }
    } else {
      // Inline leaves: a line break keeps its place; others (mentions, images) have no text.
      mark(offset);
      if (child.type.name === "hardBreak") out += "\n";
    }
  });

  if (inCode) out += "`";
  mark(block.content.size);
  return out;
};
