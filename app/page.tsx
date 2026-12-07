import { Stack, Typography } from "@mui/material";

export default function Home() {
  return (
    <Stack sx={{ flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
      <Typography color="text.secondary">
        Escolha uma nota na barra lateral ou crie uma nova.
      </Typography>
    </Stack>
  );
}
