"use client";
import { createTheme } from "@mui/material/styles";

export default createTheme({
  components: {
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: "0.5rem", background: "#ebebeb" },
      },
    },
  },
});
