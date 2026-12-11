"use client";

import { Avatar, Box, Stack, Typography } from "@mui/material";
import { useReview } from "@/components/review/review-provider";
import { USER_NAME } from "@/lib/user/current-user";

/**
 * The user's corner, along the bottom edge of the sidebar: who is studying and how today's
 * review stands. Profile, streak and settings go here.
 */
export const SidebarUserCard = () => {
  const { dueCount } = useReview();

  return (
    <Box component="section" aria-label="Você" sx={{ borderTop: 1, borderColor: "divider" }}>
      {/* The avatar is centered on the column of icons above (both centers at 38px). */}
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          gap: 1.5,
          pt: 1.5,
          pl: "24px",
          pr: 2,
          // Clears the home indicator on phones with no home button.
          pb: "calc(12px + env(safe-area-inset-bottom))",
        }}
      >
        <Avatar
          sx={{
            width: 28,
            height: 28,
            fontSize: "0.85rem",
            fontWeight: "bold",
            bgcolor: "primary.main",
          }}
        >
          {USER_NAME[0]}
        </Avatar>

        <Stack sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
            {USER_NAME}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }} noWrap>
            <StudyStatus dueCount={dueCount} />
          </Typography>
        </Stack>
      </Stack>
    </Box>
  );
};

const StudyStatus = ({ dueCount }: { dueCount: number | null }) => {
  if (dueCount === null) return "…";
  if (dueCount === 0) return "Tudo revisado por hoje";
  return dueCount === 1 ? "1 card esperando você" : `${dueCount} cards esperando você`;
};
