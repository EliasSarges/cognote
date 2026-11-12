import EditorHeaderWithProps from "@/components/editor/editor-header/editor-header-with-props";
import { Stack } from "@mui/material";
import { PropsWithChildren, Suspense } from "react";

interface LayoutProps extends PropsWithChildren {
  params: Promise<{ slug: string }>;
}

export default async function Layout({ children, params }: LayoutProps) {
  return (
    <Stack sx={{ flexGrow: 1 }}>
      <Suspense>
        <EditorHeaderWithProps params={params} />
      </Suspense>

      <Stack sx={{ flexGrow: 1, px: 8, py: 4 }}>{children}</Stack>
    </Stack>
  );
}
