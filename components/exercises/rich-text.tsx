"use client";

import type { ReactNode } from "react";
import { Box, Typography, type TypographyProps } from "@mui/material";
import { palette } from "@/app/palette";
import { parseRichText, type Inline } from "@/lib/exercises/rich-text";

export const MONOSPACE = 'ui-monospace, "Cascadia Code", "JetBrains Mono", Consolas, monospace';

/** Code blocks: dark ink on the paper, so code reads apart from prose. */
export const CODE_BLOCK = { background: "#2B2520", text: "#F1E9DD" } as const;

interface RichTextProps extends Omit<TypographyProps, "children"> {
  text: string;
  /** Cloze: draws each gap with this (an input in a lesson, a highlight elsewhere). */
  renderGap?: (index: number, inCode: boolean) => ReactNode;
  /** Code blocks break their lines instead of scrolling sideways; for narrow previews. */
  wrapCode?: boolean;
}

/**
 * An exercise text: paragraphs, ``` code blocks ``` (indentation kept, scrolls sideways when
 * long) and `inline code`. With `renderGap`, {{c::gaps}} are drawn by the caller.
 */
export const RichText = ({ text, renderGap, wrapCode, sx, ...typography }: RichTextProps) => {
  const blocks = parseRichText(text, renderGap !== undefined);

  const inline = (parts: Inline[]) =>
    parts.map((part, i) =>
      part.kind === "gap" ? (
        <span key={i}>{renderGap?.(part.index, part.inCode)}</span>
      ) : part.kind === "code" ? (
        <Box
          key={i}
          component="code"
          sx={{
            fontFamily: MONOSPACE,
            fontSize: "0.88em",
            px: 0.5,
            py: 0.125,
            borderRadius: 1,
            bgcolor: palette.hover,
          }}
        >
          {part.text}
        </Box>
      ) : (
        part.text
      ),
    );

  return (
    <Typography component="div" sx={[{ "& > * + *": { mt: 1.25 } }, ...arr(sx)]} {...typography}>
      {blocks.map((block, i) =>
        block.kind === "code" ? (
          <Box
            key={i}
            component="pre"
            aria-label={block.language ? `Código ${block.language}` : "Código"}
            sx={{
              m: 0,
              // Own spacing: the reset above would win over the parent's gap between blocks.
              "* + &": { mt: 1.25 },
              p: 1.5,
              borderRadius: 2,
              overflowX: "auto",
              bgcolor: CODE_BLOCK.background,
              color: CODE_BLOCK.text,
              fontFamily: MONOSPACE,
              fontSize: "0.85em",
              lineHeight: 1.6,
              whiteSpace: wrapCode ? "pre-wrap" : "pre",
              overflowWrap: wrapCode ? "anywhere" : undefined,
              tabSize: 4,
              // A thin, light scrollbar that belongs on the dark block.
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(241, 233, 221, 0.35) transparent",
              // Inline code styles don't apply inside a block.
              "& code": { bgcolor: "transparent", p: 0, fontSize: "1em" },
            }}
          >
            {inline(block.parts)}
          </Box>
        ) : (
          <Box key={i} sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {inline(block.parts)}
          </Box>
        ),
      )}
    </Typography>
  );
};

const arr = <T,>(sx: T | readonly T[] | undefined): T[] =>
  sx === undefined ? [] : Array.isArray(sx) ? [...sx] : [sx as T];
