"use client";

import {
  createContext,
  useCallback,
  Suspense,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Drawer, IconButton } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";

/**
 * Below this width the sidebar leaves the layout and opens as a drawer. Same as MUI's "md".
 * Anything shown or hidden with `display: { xs, md }` follows the same breakpoint.
 */
type MobileSidebarContextValue = { open: boolean; setOpen: (open: boolean) => void };

const MobileSidebarContext = createContext<MobileSidebarContextValue>({
  open: false,
  setOpen: () => {},
});

export const MobileSidebarProvider = ({ children }: PropsWithChildren) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ open, setOpen }), [open]);

  return (
    <MobileSidebarContext.Provider value={value}>
      {children}
      {/* Reads the URL, only known at runtime. */}
      <Suspense>
        <CloseOnNavigation onNavigate={close} />
      </Suspense>
    </MobileSidebarContext.Provider>
  );
};

/** Opening a note or the lesson from the drawer closes it. */
const CloseOnNavigation = ({ onNavigate }: { onNavigate: () => void }) => {
  const pathname = usePathname();
  // Only reacts to changes, never to the first render. The state lives in the provider, so it
  // can't be updated while this renders.
  const seen = useRef(pathname);
  useEffect(() => {
    if (seen.current === pathname) return;
    seen.current = pathname;
    onNavigate();
  }, [pathname, onNavigate]);
  return null;
};

/**
 * The sidebar for small screens: `children` (the same Sidebar the desktop shows) inside a drawer.
 * Its content mounts only while open.
 */
export const MobileSidebarDrawer = ({ children }: { children: ReactNode }) => {
  const { open, setOpen } = useContext(MobileSidebarContext);

  // Closes when the window grows past the breakpoint, so it never sits over the desktop layout.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 900px)");
    const onChange = () => query.matches && setOpen(false);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [setOpen]);

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      sx={{ display: { md: "none" } }}
      slotProps={{ paper: { sx: { width: "min(20rem, 85vw)" } } }}
    >
      {children}
    </Drawer>
  );
};

/** ☰ in a page header; only on small screens, where the sidebar is a drawer. */
export const MobileSidebarButton = () => {
  const { setOpen } = useContext(MobileSidebarContext);

  return (
    <IconButton
      aria-label="Abrir menu"
      onClick={() => setOpen(true)}
      sx={{ display: { md: "none" }, ml: -0.5, mr: 0.5 }}
    >
      <MenuIcon />
    </IconButton>
  );
};
