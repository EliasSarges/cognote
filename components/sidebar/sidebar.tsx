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
        background: "#F4F4F4",
        borderRight: "1px solid #E0E0E0",
        p: 2,
        gap: 2,
      }}
    >
      <SidebarHeader />

      <SidebarSearch />

      <SidebarTreeView />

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
        background: "#E0E0E0",
        borderRadius: "0.25rem",
        px: 1,
      }}
    >
      Ctrl + K
    </Box>
  );
};
