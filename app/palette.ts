/**
 * "Papel" palette: warm paper neutrals with a terracotta accent.
 * Single source of truth for the MUI theme and the BlockNote editor theme.
 * Keep `background` and `text` in sync with app/globals.css.
 */
export const palette = {
  background: "#F0EBE3",
  paper: "#F7F3ED",
  sidebar: "#E6DFD4",
  input: "#DDD5C8",
  border: "#D3C9BA",
  text: "#29231E",
  textSecondary: "#74695E",
  accent: "#C04A22",
  accentHover: "#A23C1A",
  accentSoft: "#EFC9B8",
  hover: "#E4DCD0",
  selected: "#DED3C4",
} as const;
