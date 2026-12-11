import { Suspense } from "react";
import { Box, Stack } from "@mui/material";
import { SidebarHeader } from "./sidebar-header";
import { SidebarNav, SidebarNavLinks } from "./sidebar-nav";
import { SidebarNotesHeader } from "./sidebar-notes-header";
import { SidebarSearch } from "./sidebar-search";
import { SidebarTreeView } from "./sidebar-tree-view/sidebar-tree-view";
import { SidebarUserCard } from "./sidebar-user-card";

/**
 * Top to bottom: brand, search, the app's places (Início, Revisar), the notes, and the user at
 * the bottom edge. Rows share a 12px inner gutter, so icons line up in one column and counts and
 * actions in another.
 */
export const Sidebar = () => {
  return (
    <Stack
      sx={{
        height: "100%",
        // The container sets the width: the layout column on desktop, the drawer on mobile.
        width: "100%",
        bgcolor: "background.sidebar",
        borderRight: 1,
        borderColor: "divider",
      }}
    >
      <Stack sx={{ flex: 1, minHeight: 0, px: 2, pt: 2, pb: 1 }}>
        <SidebarHeader />

        <Box sx={{ mt: 2 }}>
          <SidebarSearch />
        </Box>

        <Box sx={{ mt: 1.5 }}>
          {/* The highlight reads the URL, only known at runtime; the fallback has none. */}
          <Suspense fallback={<SidebarNavLinks />}>
            <SidebarNav />
          </Suspense>
        </Box>

        <Box sx={{ mt: 3, mb: 0.5 }}>
          <SidebarNotesHeader />
        </Box>

        {/* The tree reads the selected note from the URL, only known at runtime. */}
        <Suspense>
          <SidebarTreeView />
        </Suspense>
      </Stack>

      <SidebarUserCard />
    </Stack>
  );
};
