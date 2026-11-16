"use client";

import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView, lightDefaultTheme, Theme } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import "@blocknote/core/fonts/inter.css";
import { palette } from "@/app/palette";

const theme: Theme = {
  ...lightDefaultTheme,
  colors: {
    ...lightDefaultTheme.colors,
    editor: { background: palette.background, text: palette.text },
    menu: { background: palette.paper, text: palette.text },
    tooltip: { background: palette.input, text: palette.text },
    hovered: { background: palette.hover, text: palette.text },
    selected: { background: palette.accent, text: "#FFFFFF" },
    disabled: { background: palette.input, text: palette.textSecondary },
    border: palette.border,
    sideMenu: palette.textSecondary,
  },
};

export const EditorContent = () => {
  const editor = useCreateBlockNote();

  return <BlockNoteView editor={editor} theme={theme} />;
};
