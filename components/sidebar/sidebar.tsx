import { Suspense } from "react";
import { Stack } from "@mui/material";
import { SidebarHeader } from "./sidebar-header";
import { SidebarNewNoteButton } from "./sidebar-new-note-button";
import { ReviewLinkButton, SidebarReviewLink } from "./sidebar-review-link";
import { SidebarSearch } from "./sidebar-search";
import { SidebarTreeView } from "./sidebar-tree-view/sidebar-tree-view";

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
        p: 2,
        gap: 2,
      }}
    >
      <SidebarHeader />

      <SidebarSearch />

      {/* The highlight reads the URL, only known at runtime; the fallback is the same link unhighlighted. */}
      <Suspense fallback={<ReviewLinkButton active={false} />}>
        <SidebarReviewLink />
      </Suspense>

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
