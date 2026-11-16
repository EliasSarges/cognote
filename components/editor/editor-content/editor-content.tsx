"use client";

import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView, lightDefaultTheme, Theme } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import "@blocknote/core/fonts/inter.css";

const theme: Theme = {
  ...lightDefaultTheme,
  colors: {
    ...lightDefaultTheme.colors,
    editor: {
      background: "#ffffff",
      text: "#000000",
    },
  },
};

export const EditorContent = () => {
  const editor = useCreateBlockNote();

  return <BlockNoteView editor={editor} color="white" theme={theme} />;
};
