"use client";

import dynamic from "next/dynamic";
import { EditorSkeleton } from "@/components/editor/editor-shell";

const EditorContent = dynamic(
  () =>
    import("@/components/editor/editor-content/editor-content").then(
      (module) => module.EditorContent,
    ),
  {
    ssr: false,
    // Same skeleton the editor shows while the note loads, so there is no jump between the two.
    loading: () => <EditorSkeleton />,
  },
);

export default function Editor() {
  return <EditorContent />;
}
