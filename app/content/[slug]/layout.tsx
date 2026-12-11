import EditorHeaderWithProps from "@/components/editor/editor-header/editor-header-with-props";
import { EditorHeader } from "@/components/editor/editor-header/editor-header";
import { SaveStatusProvider } from "@/components/editor/save-status";
import { ExercisesPanel } from "@/components/exercises/exercises-panel";
import { Stack } from "@mui/material";
import { PropsWithChildren, Suspense } from "react";

interface LayoutProps extends PropsWithChildren {
  params: Promise<{ slug: string }>;
}

export default async function Layout({ children, params }: LayoutProps) {
  return (
    <SaveStatusProvider>
      {/* minHeight 0 down the chain: the editor and the panel scroll inside the screen instead of
          stretching the page (a flex item is never shorter than its content otherwise). */}
      <Stack sx={{ flexGrow: 1, minHeight: 0 }}>
        {/* The header itself, without a slug: it holds its place (skeleton) while params resolve,
            so the content below never jumps when the real header streams in. */}
        <Suspense fallback={<EditorHeader />}>
          <EditorHeaderWithProps params={params} />
        </Suspense>

        <Stack direction="row" sx={{ flexGrow: 1, minHeight: 0 }}>
          <Stack
            sx={{
              flexGrow: 1,
              minWidth: 0,
              minHeight: 0,
              overflowY: "auto",
              px: { xs: 0, md: 4 },
              py: 2,
            }}
          >
            {children}
          </Stack>

          {/* Reads the note from the URL, only known at runtime. */}
          <Suspense>
            <ExercisesPanel />
          </Suspense>
        </Stack>
      </Stack>
    </SaveStatusProvider>
  );
}
