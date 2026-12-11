"use client";

import { useRef, useState } from "react";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { palette } from "@/app/palette";
import { gapAt, hide, parseCloze, serializeCloze, shiftGaps } from "@/lib/exercises/cloze-ranges";
import { hasCode } from "@/lib/exercises/rich-text";
import { MONOSPACE } from "./rich-text";

interface ClozeFieldProps {
  /** The text with its gaps marked (the stored format). */
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  autoFocus?: boolean;
}

/**
 * Writes a cloze the way it will be read: plain text, where the parts to hide are selected and
 * highlighted. A layer behind the transparent textarea draws the highlights, so typing, selecting
 * and undo stay native. The hidden parts are listed below, each one removable.
 */
export const ClozeField = ({ value, onChange, maxLength, autoFocus }: ClozeFieldProps) => {
  const draft = parseCloze(value);
  const field = useRef<HTMLTextAreaElement>(null);
  const [selection, setSelection] = useState({ start: 0, end: 0 });

  const selected = selection.end > selection.start;
  const current = gapAt(draft.gaps, selection.start, selection.end);
  const code = hasCode(draft.text);

  const readSelection = () => {
    const el = field.current;
    if (el) setSelection({ start: el.selectionStart, end: el.selectionEnd });
  };

  const toggle = () => {
    if (current) {
      onChange(serializeCloze({ ...draft, gaps: draft.gaps.filter((g) => g !== current) }));
    } else if (selected) {
      onChange(serializeCloze({ ...draft, gaps: hide(draft, selection.start, selection.end) }));
      // Back to typing right after what was hidden.
      const el = field.current;
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(selection.end, selection.end);
        readSelection();
      });
    }
  };

  // The same box for both layers, so the highlights sit exactly under the letters.
  const layer = {
    gridArea: "1 / 1",
    m: 0,
    p: "8.5px 14px",
    border: 0,
    font: "inherit",
    fontFamily: code ? MONOSPACE : "inherit",
    fontSize: code ? "0.9rem" : "1rem",
    lineHeight: 1.6,
    letterSpacing: "inherit",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    tabSize: 4,
  } as const;

  return (
    <Stack sx={{ gap: 1 }}>
      <Typography component="label" htmlFor="cloze-text" variant="caption" color="text.secondary">
        Texto
      </Typography>

      <Box
        sx={{
          display: "grid",
          borderRadius: "0.5rem",
          border: 1,
          borderColor: "divider",
          bgcolor: palette.input,
          "&:hover": { borderColor: "text.primary" },
          "&:focus-within": { outline: 2, outlineColor: "primary.main", outlineOffset: -1 },
        }}
      >
        {/* Highlights; its text is invisible, only the marks show. A trailing space keeps a
            final empty line as tall as the textarea's. */}
        <Box aria-hidden sx={{ ...layer, color: "transparent", minHeight: "5.6em" }}>
          {segments(draft.text, draft.gaps).map((part, i) =>
            part.hidden ? (
              <Box
                key={i}
                component="mark"
                sx={{
                  color: "transparent",
                  bgcolor: palette.accentSoft,
                  borderRadius: "3px",
                  boxShadow: `0 0 0 2px ${palette.accentSoft}`,
                }}
              >
                {part.text}
              </Box>
            ) : (
              <span key={i}>{part.text}</span>
            ),
          )}{" "}
        </Box>

        <Box
          component="textarea"
          id="cloze-text"
          ref={field}
          value={draft.text}
          autoFocus={autoFocus}
          maxLength={maxLength}
          spellCheck={!code}
          placeholder="Escreva o texto e selecione o que esconder."
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
            const next = e.target.value;
            onChange(serializeCloze({ text: next, gaps: shiftGaps(draft.gaps, draft.text, next) }));
          }}
          onSelect={readSelection}
          onKeyUp={readSelection}
          onMouseUp={readSelection}
          sx={{
            ...layer,
            resize: "none",
            overflow: "hidden",
            outline: "none",
            bgcolor: "transparent",
            color: "text.primary",
            caretColor: palette.accent,
            "&::placeholder": { color: "text.secondary", opacity: 1 },
          }}
        />
      </Box>

      <Stack direction="row" sx={{ alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Button
          size="small"
          variant="outlined"
          // Keeps the selection: the field doesn't lose focus on a click.
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggle}
          disabled={!selected && !current}
          startIcon={current ? <VisibilityOutlinedIcon /> : <VisibilityOffOutlinedIcon />}
          sx={{ textTransform: "none", whiteSpace: "nowrap" }}
        >
          {current ? "Mostrar trecho" : "Esconder trecho"}
        </Button>
        {draft.gaps.length === 0 && (
          <Typography variant="caption" color="text.secondary">
            Selecione palavras do texto para virarem lacunas.
          </Typography>
        )}
      </Stack>

      {draft.gaps.length > 0 && (
        <Stack direction="row" sx={{ gap: 0.75, flexWrap: "wrap", alignItems: "center" }}>
          <Typography variant="caption" color="text.secondary">
            {draft.gaps.length === 1 ? "Lacuna:" : `${draft.gaps.length} lacunas:`}
          </Typography>
          {draft.gaps.map((gap) => (
            <Chip
              key={`${gap.start}:${gap.end}`}
              size="small"
              label={draft.text.slice(gap.start, gap.end)}
              onDelete={() =>
                onChange(serializeCloze({ ...draft, gaps: draft.gaps.filter((g) => g !== gap) }))
              }
              sx={{
                maxWidth: "100%",
                bgcolor: palette.accentSoft,
                fontFamily: code ? MONOSPACE : undefined,
              }}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
};

/** The text cut into plain and hidden parts, in order. */
const segments = (text: string, gaps: { start: number; end: number }[]) => {
  const parts: { text: string; hidden: boolean }[] = [];
  let last = 0;
  for (const gap of [...gaps].sort((a, b) => a.start - b.start)) {
    if (gap.start > last) parts.push({ text: text.slice(last, gap.start), hidden: false });
    parts.push({ text: text.slice(gap.start, gap.end), hidden: true });
    last = gap.end;
  }
  if (last < text.length) parts.push({ text: text.slice(last), hidden: false });
  return parts;
};
