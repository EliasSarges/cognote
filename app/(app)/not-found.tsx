"use client";

import Link from "next/link";
import { Box, Button, Stack, Typography } from "@mui/material";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import SearchOffOutlinedIcon from "@mui/icons-material/SearchOffOutlined";
import { useItemActions } from "@/components/notes/use-item-actions";

/**
 * Replaces Next's default 404, which follows the OS dark mode and also turns the body text
 * white (breaking the sidebar). Rendered inside the (app) layout, so the sidebar stays.
 */
export default function NotFound() {
  const actions = useItemActions();

  return (
    <Stack sx={{ flexGrow: 1, alignItems: "center", justifyContent: "center", p: 4 }}>
      <Stack sx={{ alignItems: "center", gap: 2, maxWidth: 420, textAlign: "center" }}>
        <Box
          sx={{
            display: "grid",
            placeItems: "center",
            width: 64,
            height: 64,
            borderRadius: "50%",
            bgcolor: "primary.light",
            color: "primary.dark",
          }}
        >
          <SearchOffOutlinedIcon fontSize="large" />
        </Box>

        <Typography variant="overline" color="primary" sx={{ fontWeight: 600, letterSpacing: 2 }}>
          Erro 404
        </Typography>

        <Typography variant="h5" component="h1" sx={{ fontWeight: 600 }}>
          Página não encontrada
        </Typography>

        <Typography color="text.secondary">
          O endereço não existe ou a nota foi apagada. Escolha outra na barra lateral ou comece uma
          nova.
        </Typography>

        <Stack direction="row" sx={{ gap: 1, mt: 1 }}>
          <Button component={Link} href="/" variant="outlined">
            Voltar ao início
          </Button>
          <Button
            variant="contained"
            disableElevation
            startIcon={<NoteAddOutlinedIcon />}
            onClick={() => actions.newNote(null)}
          >
            Nova nota
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}
