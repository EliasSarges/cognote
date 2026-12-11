"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import cognoteIcon from "@/assets/cognote-icon.svg";
import { authApi } from "@/lib/api/auth-api";
import { ApiError } from "@/lib/api/client";
import { safeNextPath } from "@/lib/auth/login-redirect";
import { RULED_PAPER } from "@/lib/ui/ruled-paper";

/** The login form, sending the user back to `?next=` (a path of this app) once signed in. */
export const LoginFromUrl = () => <LoginScreen next={useSearchParams().get("next")} />;

/**
 * Split screen: the brand and what the app does on a terracotta panel, the form on paper.
 * Phones stack them, with the panel reduced to a band above the form; very wide screens cap
 * both columns' content so lines and fields never stretch.
 */
export const LoginScreen = ({ next }: { next: string | null }) => (
  <Box
    component="main"
    sx={{
      minHeight: "100dvh",
      display: "grid",
      gridTemplateColumns: { xs: "1fr", md: "minmax(0, 5fr) minmax(0, 6fr)" },
      gridTemplateRows: { xs: "auto 1fr", md: "1fr" },
      bgcolor: "background.default",
    }}
  >
    <BrandPanel />
    <Stack
      sx={{
        // From md up, the form hugs the seam, mirroring the brand column: on wide screens the two
        // read as one centered composition instead of drifting to the far edges.
        alignItems: { xs: "center", md: "flex-start" },
        // Phones keep the form at the top, clear of the on-screen keyboard.
        justifyContent: { xs: "flex-start", sm: "center" },
        px: { xs: 2.5, sm: 4, md: 6, lg: 8, xl: 12 },
        py: { xs: 4, sm: 6 },
        backgroundImage: RULED_PAPER,
      }}
    >
      <LoginForm next={next} />
    </Stack>
  </Box>
);

/** Stacked layout (below md) on a screen too short for the band and the form together. */
const SHORT_STACKED = "@media (max-width: 899.95px) and (max-height: 480px)";

const STEPS: { icon: ReactNode; text: string }[] = [
  { icon: <EditOutlinedIcon fontSize="small" />, text: "Escreva suas notas" },
  { icon: <StyleOutlinedIcon fontSize="small" />, text: "Transforme-as em exercícios" },
  { icon: <ScheduleRoundedIcon fontSize="small" />, text: "Revise na hora certa" },
];

const BrandPanel = () => (
  <Stack
    component="aside"
    sx={{
      bgcolor: "primary.main",
      color: "primary.contrastText",
      px: { xs: 2.5, sm: 4, md: 6, lg: 8, xl: 12 },
      py: { xs: 2.5, sm: 3, md: 6 },
      // The column's content keeps a readable width however wide the screen is.
      alignItems: { md: "flex-end" },
      // Phones held sideways: the band shrinks to the logo, leaving the height to the form.
      [SHORT_STACKED]: { py: 1.5 },
    }}
  >
    <Stack
      sx={{
        width: "100%",
        maxWidth: { md: 440, xl: 560 },
        height: "100%",
        justifyContent: "space-between",
        gap: { xs: 1.5, md: 6 },
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", gap: 1.25 }}>
        <Box
          sx={{
            display: "flex",
            p: 0.75,
            borderRadius: "0.7rem",
            bgcolor: "rgba(255, 255, 255, 0.16)",
          }}
        >
          <Image src={cognoteIcon} alt="" width={22} height={22} />
        </Box>
        <Typography sx={{ fontSize: "1.25rem", fontWeight: 700 }}>Cognote</Typography>
      </Stack>

      <Box sx={{ [SHORT_STACKED]: { display: "none" } }}>
        <Typography
          component="p"
          sx={{
            fontWeight: 700,
            lineHeight: 1.15,
            fontSize: { xs: "1.15rem", sm: "1.35rem", md: "2.1rem", lg: "2.5rem", xl: "3.25rem" },
          }}
        >
          Notas que viram revisão.
        </Typography>

        {/* Phones get only the line above: the form must stay within the first screen. */}
        <Stack component="ul" sx={{ display: { xs: "none", md: "flex" }, gap: 1.5, p: 0, mt: 4 }}>
          {STEPS.map((step) => (
            <Stack
              key={step.text}
              component="li"
              direction="row"
              sx={{ alignItems: "center", gap: 1.5, listStyle: "none" }}
            >
              <Box
                sx={{
                  display: "grid",
                  placeItems: "center",
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  bgcolor: "rgba(255, 255, 255, 0.16)",
                }}
              >
                {step.icon}
              </Box>
              <Typography sx={{ fontSize: { md: "1.05rem", xl: "1.3rem" } }}>
                {step.text}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Box>

      <Typography sx={{ display: { xs: "none", md: "block" }, fontSize: "0.85rem", opacity: 0.85 }}>
        O acesso é por convite.
      </Typography>
    </Stack>
  </Stack>
);

const LoginForm = ({ next }: { next: string | null }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await authApi.login(email.trim(), password);
      // A full load: every provider starts fresh, with this user's session.
      window.location.replace(safeNextPath(next));
    } catch (e) {
      setError(
        e instanceof ApiError && e.status !== 502 && e.status !== 504
          ? e.message
          : "Não foi possível entrar agora. Tente novamente em instantes.",
      );
      setSubmitting(false);
    }
  };

  return (
    <Stack
      component="form"
      onSubmit={submit}
      noValidate
      sx={{
        width: "100%",
        maxWidth: { xs: 380, xl: 460 },
        gap: 3,
        p: { xs: 3, sm: 4, xl: 5 },
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: "1rem",
      }}
    >
      <Box>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
          Entrar
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Use o e-mail do seu convite.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" variant="outlined">
          {error}
        </Alert>
      )}

      <Stack sx={{ gap: 2 }}>
        <TextField
          label="E-mail"
          type="email"
          name="email"
          autoComplete="username"
          autoFocus
          required
          fullWidth
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label="Senha"
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          required
          fullWidth
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    edge="end"
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    onClick={() => setShowPassword((shown) => !shown)}
                  >
                    {showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </Stack>

      <Button
        type="submit"
        variant="contained"
        size="large"
        disableElevation
        disabled={submitting || !email.trim() || !password}
      >
        {submitting ? "Entrando…" : "Entrar"}
      </Button>

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: { md: "none" }, textAlign: "center" }}
      >
        O acesso é por convite.
      </Typography>
    </Stack>
  );
};
