import { Suspense } from "react";
import { Box, Stack, TextField } from "@mui/material";
import { SidebarHeader } from "./sidebar-header";
import { SidebarNewNoteButton } from "./sidebar-new-note-button";
import { SidebarTreeView } from "./sidebar-tree-view/sidebar-tree-view";

export const Sidebar = () => {
  return (
    <Stack
      sx={{
        height: "100%",
        width: "20rem",
        // Keeps its width when the editor's content is wide.
        flexShrink: 0,
        bgcolor: "background.sidebar",
        borderRight: 1,
        borderColor: "divider",
        p: 2,
        gap: 2,
      }}
    >
      <SidebarHeader />

      <SidebarSearch />

      {/* The tree reads the selected note from the URL, only known at runtime. */}
      <Suspense>
        <SidebarTreeView />
      </Suspense>

      <Stack sx={{ mt: "auto" }}>
        <SidebarNewNoteButton />
      </Stack>
    </Stack>
  );
};

export const SidebarSearch = () => {
  return (
    <TextField
      size="small"
      placeholder="Buscar Notas"
      slotProps={{
        input: {
          endAdornment: <SearchShortcut />,
        },
      }}
    />
  );
};

const SearchShortcut = () => {
  return (
    <Box
      sx={{
        fontSize: "0.7rem",
        color: "text.secondary",
        textWrap: "nowrap",
        bgcolor: "divider",
        borderRadius: "0.25rem",
        px: 1,
      }}
    >
      Ctrl + K
    </Box>
  );
};
