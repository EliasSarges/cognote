"use client";

import dynamic from "next/dynamic";

const EditorContent = dynamic(
  () =>
    import("@/components/editor/editor-content/editor-content").then(
      (module) => module.EditorContent,
    ),
  {
    ssr: false,
    loading: () => <div>Loading editor...</div>,
  },
);

export default function Editor() {
  return <EditorContent />;
}
