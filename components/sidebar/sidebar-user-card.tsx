"use client";

import { useState } from "react";
import { Avatar, Box, IconButton, Skeleton, Stack, Tooltip, Typography } from "@mui/material";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import { useReview } from "@/components/review/review-provider";
import { useDialogs } from "@/components/dialogs/dialogs-provider";
import { useSession } from "@/components/session/session-provider";

/**
 * The user's corner, along the bottom edge of the sidebar: who is studying, how today's review
 * stands, and the way out. Profile, streak and settings go here.
 */
export const SidebarUserCard = () => {
  const { dueCount } = useReview();
  const { user, signOut } = useSession();
  const dialogs = useDialogs();
  const [signingOut, setSigningOut] = useState(false);

  const name = user ? `${user.firstName} ${user.lastName}`.trim() : null;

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
          pr: 1,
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
          {user?.firstName[0]?.toUpperCase()}
        </Avatar>

        <Stack sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
            {name ?? <Skeleton width={96} />}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }} noWrap>
            <StudyStatus dueCount={dueCount} />
          </Typography>
        </Stack>

        <Tooltip title="Sair">
          <span>
            <IconButton
              aria-label="Sair"
              size="small"
              disabled={signingOut}
              onClick={async () => {
                const confirmed = await dialogs.confirm({
                  title: "Sair do Cognote?",
                  message: "Para voltar, entre de novo com seu e-mail e senha.",
                  confirmLabel: "Sair",
                });
                if (!confirmed) return;
                setSigningOut(true);
                void signOut();
              }}
              sx={{ color: "text.secondary" }}
            >
              <LogoutRoundedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
    </Box>
  );
};

const StudyStatus = ({ dueCount }: { dueCount: number | null }) => {
  if (dueCount === null) return "…";
  if (dueCount === 0) return "Tudo revisado por hoje";
  return dueCount === 1 ? "1 card esperando você" : `${dueCount} cards esperando você`;
};
