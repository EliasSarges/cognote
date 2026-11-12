import { Button } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";

export const SidebarNewNoteButton = () => {
  return (
    <Button
      variant="outlined"
      sx={{
        border: "1px solid #E0E0E0",
        color: "#000",
        mt: 2,
        textTransform: "none",
        borderRadius: "0.5rem",
        borderStyle: "dashed",
        borderWidth: 2,
      }}
      endIcon={<AddIcon />}
    >
      Nova Nota
    </Button>
  );
};
