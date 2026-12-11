import type { ReactNode } from "react";
import { Box, Skeleton, Stack } from "@mui/material";

/**
 * Matches BlockNote's side padding, so the title lines up with the text. BlockNote's 54px leaves
 * room for its drag handle; phones have no hover to show it, so globals.css narrows it there too.
 */
const EDITOR_INSET = { xs: "16px", md: "54px" };

/**
 * Layout of the note editor: title on top, body below. The loaded editor and its skeleton
 * both render through it, so the placeholder always has the real proportions.
 */
export const EditorShell = ({ title, children }: { title: ReactNode; children: ReactNode }) => (
  <Stack sx={{ gap: 1 }}>
    <Box sx={{ px: EDITOR_INSET }}>{title}</Box>
    {children}
  </Stack>
);

/** Widths of the fake paragraph lines, so they read as text rather than as a block. */
const LINE_WIDTHS = ["92%", "78%", "86%", "64%", "40%"];

export const EditorSkeleton = () => (
  <EditorShell title={<Skeleton variant="text" width="45%" sx={{ fontSize: "2rem" }} />}>
    <Stack sx={{ px: EDITOR_INSET, gap: 0.5 }}>
      {LINE_WIDTHS.map((width) => (
        <Skeleton key={width} variant="text" width={width} />
      ))}
    </Stack>
  </EditorShell>
);
