"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, ButtonBase, Typography } from "@mui/material";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import { useReview } from "@/components/review/review-provider";

/** Entry to the lesson screen, highlighted while on it. Reads the URL: render inside Suspense. */
export const SidebarReviewLink = () => <ReviewLinkButton active={usePathname() === "/review"} />;

/** Entry to the lesson screen, with how many exercises are due now. */
export const ReviewLinkButton = ({ active }: { active: boolean }) => {
  const { dueCount } = useReview();
  const hasDue = (dueCount ?? 0) > 0;

  return (
    <ButtonBase
      component={Link}
      href="/review"
      sx={{
        justifyContent: "flex-start",
        gap: 1,
        px: 1.5,
        py: 1,
        borderRadius: 2,
        bgcolor: active ? "action.selected" : "transparent",
        "&:hover": { bgcolor: active ? "action.selected" : "action.hover" },
      }}
    >
      <StyleOutlinedIcon fontSize="small" sx={{ color: "text.secondary" }} />
      <Typography sx={{ fontWeight: "medium" }}>Revisar</Typography>

      {dueCount !== null && (
        <Box
          component="span"
          aria-label={`${dueCount} para revisar`}
          sx={{
            ml: "auto",
            minWidth: 24,
            px: 0.75,
            borderRadius: 3,
            textAlign: "center",
            fontSize: "0.75rem",
            fontWeight: "bold",
            lineHeight: "20px",
            bgcolor: hasDue ? "primary.main" : "action.hover",
            color: hasDue ? "primary.contrastText" : "text.secondary",
          }}
        >
          {dueCount}
        </Box>
      )}
    </ButtonBase>
  );
};
