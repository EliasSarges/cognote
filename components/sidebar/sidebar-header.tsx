import { Box, Stack, Typography } from "@mui/material";
import Image from "next/image";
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
      <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            p: 1,
            backgroundColor: "#3a65e6",
            borderRadius: "0.8rem",
          }}
        >
          <Image src={cognoteIcon} alt="Cognote Icon" width={20} height={20} />
        </Box>

        <Typography sx={{ fontSize: "1.3rem", fontWeight: "bold" }}>
          Cognote
        </Typography>
      </Stack>

      <Typography sx={{ textTransform: "capitalize", fontWeight: "medium" }}>
        elias
      </Typography>
    </Stack>
  );
};
