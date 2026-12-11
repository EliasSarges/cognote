"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { Box, Button, ButtonBase, Chip, Skeleton, Stack, Typography } from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ShuffleRoundedIcon from "@mui/icons-material/ShuffleRounded";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import { useNotes } from "@/components/notes/notes-provider";
import { useItemActions } from "@/components/notes/use-item-actions";
import { useReview } from "@/components/review/review-provider";
import { MobileSidebarButton } from "@/components/sidebar/mobile-sidebar";
import { RULED_PAPER } from "@/lib/ui/ruled-paper";
import { useSession } from "@/components/session/session-provider";

/** How many notes the home offers as shortcuts; the rest are in the sidebar. */
const SHORTCUTS = 6;

const subscribeNothing = () => () => {};

const greetingFor = (hour: number) =>
  hour < 5 ? "Boa noite" : hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

const today = () =>
  new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

/**
 * The reader's clock, so it can only be known in the browser: null while prerendering and
 * hydrating. Strings keep the snapshot stable between reads.
 */
const useClock = () => {
  const greeting = useSyncExternalStore(
    subscribeNothing,
    () => greetingFor(new Date().getHours()),
    () => null,
  );
  const date = useSyncExternalStore(subscribeNothing, today, () => null);
  return { greeting, date };
};

/** The start page: a greeting, today's review and the way into writing. */
export const Home = () => {
  const { greeting, date } = useClock();
  const { user } = useSession();

  return (
    <Stack sx={{ flexGrow: 1, minWidth: 0, overflowY: "auto" }}>
      {/* Small screens have no sidebar in view: this bar is the way to it. */}
      <Stack
        direction="row"
        sx={{
          display: { md: "none" },
          alignItems: "center",
          gap: 1,
          p: 1,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <MobileSidebarButton />
        <Typography sx={{ fontWeight: "bold" }}>Cognote</Typography>
      </Stack>

      <Stack
        sx={{
          width: "100%",
          maxWidth: 640,
          mx: "auto",
          my: { md: "auto" },
          px: { xs: 2.5, sm: 4 },
          py: { xs: 4, md: 6 },
          gap: 4,
        }}
      >
        <Stack sx={{ gap: 0.5 }}>
          <Typography
            variant="overline"
            color="primary"
            sx={{ fontWeight: 600, letterSpacing: 1.5, minHeight: 32 }}
          >
            {date}
          </Typography>
          <Typography
            variant="h4"
            component="h1"
            sx={{ fontWeight: 700, fontSize: { xs: "1.8rem", sm: "2.2rem" } }}
          >
            {greeting ?? "Olá"}
            {user ? `, ${user.firstName}` : ""}.
          </Typography>
          <Typography color="text.secondary">O que vamos estudar hoje?</Typography>
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 2,
          }}
        >
          <ReviewCard />
          <WriteCard />
        </Box>

        <NoteShortcuts />
      </Stack>
    </Stack>
  );
};

const Card = ({ children, sx }: { children: ReactNode; sx?: object }) => (
  <Stack
    sx={{
      p: 2.5,
      gap: 1.5,
      borderRadius: 3,
      border: 1,
      borderColor: "divider",
      bgcolor: "background.paper",
      boxShadow: "0 1px 0 rgba(41, 35, 30, 0.04), 0 10px 24px -18px rgba(41, 35, 30, 0.45)",
      ...sx,
    }}
  >
    {children}
  </Stack>
);

const ReviewCard = () => {
  const { dueCount } = useReview();
  const hasDue = (dueCount ?? 0) > 0;

  return (
    <Card>
      <Stack direction="row" sx={{ alignItems: "center", gap: 1, color: "text.secondary" }}>
        <StyleOutlinedIcon fontSize="small" />
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Revisar
        </Typography>
      </Stack>

      <Stack direction="row" sx={{ alignItems: "baseline", gap: 1 }}>
        {dueCount === null ? (
          <Skeleton variant="text" width={48} sx={{ fontSize: "2.6rem" }} />
        ) : (
          <Typography
            sx={{
              fontSize: "2.6rem",
              fontWeight: 700,
              lineHeight: 1.1,
              color: hasDue ? "primary.main" : "text.secondary",
            }}
          >
            {dueCount}
          </Typography>
        )}
        <Typography color="text.secondary">
          {dueCount === 0 ? "tudo em dia" : dueCount === 1 ? "card para hoje" : "cards para hoje"}
        </Typography>
      </Stack>

      {/* With nothing due, free practice takes the main spot. */}
      <Stack direction="row" sx={{ mt: "auto", gap: 1, flexWrap: "wrap" }}>
        {hasDue && (
          <Button
            component={Link}
            href="/review"
            variant="contained"
            disableElevation
            endIcon={<ArrowForwardRoundedIcon />}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Começar revisão
          </Button>
        )}
        <Button
          component={Link}
          href="/review?mode=practice"
          variant={hasDue ? "text" : "outlined"}
          startIcon={<ShuffleRoundedIcon />}
          sx={{ textTransform: "none", borderRadius: 2 }}
        >
          Treino livre
        </Button>
      </Stack>
    </Card>
  );
};

/** A sheet of ruled paper: clicking it starts a new note at the workspace root. */
const WriteCard = () => {
  const actions = useItemActions();
  const [creating, setCreating] = useState(false);

  const create = async () => {
    setCreating(true);
    try {
      await actions.newNote(null);
    } finally {
      setCreating(false);
    }
  };

  return (
    <ButtonBase
      onClick={() => void create()}
      disabled={creating}
      sx={{
        display: "block",
        textAlign: "left",
        borderRadius: 3,
        transition: "transform 160ms ease",
        "&:hover": { transform: "translateY(-2px) rotate(-0.4deg)" },
        "&:hover .write-cta": { color: "primary.main" },
      }}
    >
      <Card
        sx={{
          height: "100%",
          backgroundImage: RULED_PAPER,
          backgroundPosition: "0 14px",
          position: "relative",
          pl: 5,
          // The red margin line of a notebook page.
          "&::before": {
            content: '""',
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 28,
            width: "1.5px",
            bgcolor: "primary.light",
          },
        }}
      >
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, color: "text.secondary" }}>
          <EditOutlinedIcon fontSize="small" />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Escrever
          </Typography>
        </Stack>

        <Typography sx={{ fontSize: "1.15rem", fontWeight: 600, lineHeight: 1.4 }}>
          Uma página em branco para a próxima ideia.
        </Typography>

        <Typography
          className="write-cta"
          sx={{
            mt: "auto",
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            fontWeight: 600,
            color: "text.secondary",
            transition: "color 160ms",
          }}
        >
          {creating ? "Criando…" : "Nova nota"}
          <ArrowForwardRoundedIcon fontSize="small" />
        </Typography>
      </Card>
    </ButtonBase>
  );
};

const NoteShortcuts = () => {
  const { items, loading } = useNotes();
  const notes = items.filter((item) => item.kind === "note").slice(0, SHORTCUTS);

  if (!loading && notes.length === 0) return null;

  return (
    <Stack sx={{ gap: 1.5 }}>
      <Typography
        variant="caption"
        sx={{
          color: "text.secondary",
          fontWeight: "bold",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        Abrir uma nota
      </Typography>

      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
        {loading
          ? [96, 72, 128].map((width) => (
              <Skeleton key={width} variant="rounded" width={width} height={32} />
            ))
          : notes.map((note) => (
              <Chip
                key={note.id}
                component={Link}
                href={`/content/${note.id}`}
                clickable
                icon={<DescriptionOutlinedIcon />}
                label={note.title || "Sem título"}
                variant="outlined"
                sx={{ maxWidth: "100%", bgcolor: "background.paper", borderColor: "divider" }}
              />
            ))}
      </Stack>
    </Stack>
  );
};
