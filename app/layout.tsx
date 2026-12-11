import "./globals.css";
import theme from "./theme";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v13-appRouter";
import { Box, Stack, ThemeProvider } from "@mui/material";
import { Sidebar } from "@/components/sidebar/sidebar";
import { MobileSidebarDrawer, MobileSidebarProvider } from "@/components/sidebar/mobile-sidebar";
import { palette } from "./palette";
import { NotesProvider } from "@/components/notes/notes-provider";
import { DialogsProvider } from "@/components/dialogs/dialogs-provider";
import { RateLimitNotice } from "@/components/notes/rate-limit-notice";
import { ReviewProvider } from "@/components/review/review-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cognote",
  description: "Notas que viram revisão: escreva, crie exercícios e revise no momento certo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
  // Colors the phone's status bar (and, later, the installed app's title bar).
  themeColor: palette.background,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body>
        <AppRouterCacheProvider>
          <ThemeProvider theme={theme}>
            <DialogsProvider>
              <NotesProvider>
                <ReviewProvider>
                  <MobileSidebarProvider>
                    {/* dvh: the height left by the phone browser's toolbars, not the full screen. */}
                    <Stack direction="row" sx={{ height: "100dvh", width: "100%" }}>
                      {/* Desktop: a fixed column. Small screens: the same sidebar, as a drawer. */}
                      <Box
                        sx={{ display: { xs: "none", md: "flex" }, width: "20rem", flexShrink: 0 }}
                      >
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
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
