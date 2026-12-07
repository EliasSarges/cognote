"use client";
import { createTheme } from "@mui/material/styles";
import { palette } from "./palette";

declare module "@mui/material/styles" {
  interface TypeBackground {
    sidebar: string;
    input: string;
  }
}

export default createTheme({
  palette: {
    mode: "light",
    primary: {
      main: palette.accent,
      dark: palette.accentHover,
      light: palette.accentSoft,
      contrastText: "#FFFFFF",
    },
    background: {
      default: palette.background,
      paper: palette.paper,
      sidebar: palette.sidebar,
      input: palette.input,
    },
    text: {
      primary: palette.text,
      secondary: palette.textSecondary,
    },
    divider: palette.border,
    action: {
      hover: palette.hover,
      selected: palette.selected,
      // Selected rows/items are tinted with the accent; the default 0.08 was too faint.
      selectedOpacity: 0.16,
    },
  },
  components: {
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: "0.5rem",
          background: theme.palette.background.input,
        }),
        notchedOutline: ({ theme }) => ({
          borderColor: theme.palette.divider,
        }),
      },
    },
  },
});
