import { Box, Stack } from "@mui/material";
import { Sidebar } from "@/components/sidebar/sidebar";
import { MobileSidebarDrawer, MobileSidebarProvider } from "@/components/sidebar/mobile-sidebar";
import { NotesProvider } from "@/components/notes/notes-provider";
import { DialogsProvider } from "@/components/dialogs/dialogs-provider";
import { RateLimitNotice } from "@/components/notes/rate-limit-notice";
import { ReviewProvider } from "@/components/review/review-provider";
import { SessionProvider } from "@/components/session/session-provider";

/** Everything behind the login: the sidebar, the notes and the review, for the signed-in user. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <SessionProvider>
      <DialogsProvider>
        <NotesProvider>
          <ReviewProvider>
            <MobileSidebarProvider>
              {/* dvh: the height left by the phone browser's toolbars, not the full screen. */}
              <Stack direction="row" sx={{ height: "100dvh", width: "100%" }}>
                {/* Desktop: a fixed column. Small screens: the same sidebar, as a drawer. */}
                <Box sx={{ display: { xs: "none", md: "flex" }, width: "20rem", flexShrink: 0 }}>
                  <Sidebar />
                </Box>

                {children}
              </Stack>

              <MobileSidebarDrawer>
                <Sidebar />
              </MobileSidebarDrawer>
            </MobileSidebarProvider>

            <RateLimitNotice />
          </ReviewProvider>
        </NotesProvider>
      </DialogsProvider>
    </SessionProvider>
  );
}
