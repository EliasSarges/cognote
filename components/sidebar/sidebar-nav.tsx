"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, ButtonBase, Stack, Typography } from "@mui/material";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import { useReview } from "@/components/review/review-provider";

/** The app's places: Início and Revisar. Reads the URL: render inside Suspense. */
export const SidebarNav = () => <SidebarNavLinks pathname={usePathname()} />;

/** Same menu with nothing highlighted, for before the URL is known (Suspense fallback). */
export const SidebarNavLinks = ({ pathname }: { pathname?: string }) => {
  const { dueCount } = useReview();

  return (
    <Stack component="nav" aria-label="Navegação" sx={{ gap: 0.25 }}>
      <NavLink href="/" icon={<HomeOutlinedIcon fontSize="small" />} active={pathname === "/"}>
        Início
      </NavLink>
      <NavLink
        href="/review"
        icon={<StyleOutlinedIcon fontSize="small" />}
        active={pathname === "/review"}
        badge={dueCount}
      >
        Revisar
      </NavLink>
    </Stack>
  );
};

interface NavLinkProps {
  href: string;
  icon: ReactNode;
  active: boolean;
  children: ReactNode;
  /** A count on the right; highlighted when above zero. */
  badge?: number | null;
}

/** A row styled like the note rows below it: 32px tall, 12px inner gutter. */
const NavLink = ({ href, icon, active, children, badge }: NavLinkProps) => (
  <ButtonBase
    component={Link}
    href={href}
    aria-current={active ? "page" : undefined}
    sx={{
      justifyContent: "flex-start",
      gap: 1,
      height: 32,
      pl: 1.5,
      pr: 1.5,
      borderRadius: 1,
      color: active ? "primary.dark" : "text.primary",
      bgcolor: active ? "action.selected" : "transparent",
      "&:hover": { bgcolor: active ? "action.selected" : "action.hover" },
      "& .MuiSvgIcon-root": { color: active ? "primary.dark" : "text.secondary" },
    }}
  >
    {icon}
    <Typography sx={{ fontWeight: active ? 500 : 400 }}>{children}</Typography>

    {badge != null && (
      <Box
        component="span"
        aria-label={`${badge} para revisar`}
        sx={{
          ml: "auto",
          minWidth: 22,
          px: 0.75,
          borderRadius: 3,
          textAlign: "center",
          fontSize: "0.72rem",
          fontWeight: "bold",
          lineHeight: "18px",
          bgcolor: badge > 0 ? "primary.main" : "action.hover",
          color: badge > 0 ? "primary.contrastText" : "text.secondary",
        }}
      >
        {badge}
      </Box>
    )}
  </ButtonBase>
);
