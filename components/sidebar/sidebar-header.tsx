import { Box, Stack, Typography } from "@mui/material";
import Image from "next/image";
import Link from "next/link";
import cognoteIcon from "@/assets/cognote-icon.svg";

export const SidebarHeader = () => {
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      {/* Logo and name lead home. A plain Link wrapper: a server component can't pass Link as MUI's `component`. */}
      <Link
        href="/"
        aria-label="Ir para o início"
        style={{ color: "inherit", textDecoration: "none" }}
      >
        <Stack
          direction="row"
          sx={{ alignItems: "center", gap: 1, "&:hover": { opacity: 0.85 } }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              p: 1,
              bgcolor: "primary.main",
              borderRadius: "0.8rem",
            }}
          >
            <Image
              src={cognoteIcon}
              alt="Cognote Icon"
              width={20}
              height={20}
            />
          </Box>

          <Typography sx={{ fontSize: "1.3rem", fontWeight: "bold" }}>
            Cognote
          </Typography>
        </Stack>
      </Link>

      <Typography sx={{ textTransform: "capitalize", fontWeight: "medium" }}>
        elias
      </Typography>
    </Stack>
  );
};
