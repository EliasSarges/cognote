"use client";

import {
  FormattingToolbar,
  FormattingToolbarController,
  getFormattingToolbarItems,
  useBlockNoteEditor,
  useComponentsContext,
} from "@blocknote/react";
import { useMediaQuery } from "@mui/material";
import SpaceBarRoundedIcon from "@mui/icons-material/SpaceBarRounded";
import { useExercisesPanel } from "@/components/exercises/exercises-panel-state";
import { clozeFromSelection } from "@/lib/exercises/cloze-from-selection";
import { startExerciseDraft } from "@/lib/exercises/exercise-draft";

/** Left out on phones, where the full toolbar is wider than the screen. Keys are BlockNote's. */
const PHONE_HIDDEN = new Set([
  "textAlignLeftButton",
  "textAlignCenterButton",
  "textAlignRightButton",
  "nestBlockButton",
  "unnestBlockButton",
]);

/**
 * BlockNote's formatting toolbar (shown over selected text), plus "Lacuna", which turns the
 * selection into a cloze exercise. Phones get the writing essentials: block type, bold, italic,
 * underline, strike, color, link and Lacuna; alignment and indentation stay on larger screens.
 */
export const EditorToolbar = ({ noteId }: { noteId: number }) => {
  const phone = useMediaQuery("(max-width: 599.95px)");

  return (
    <FormattingToolbarController
      formattingToolbar={() => (
        <FormattingToolbar>
          {getFormattingToolbarItems().filter(
            (item) => !(phone && PHONE_HIDDEN.has(String(item.key))),
          )}
          <ClozeButton noteId={noteId} />
        </FormattingToolbar>
      )}
    />
  );
};

/** Opens the exercises panel with a cloze of the selected block, the selection as the gap. */
const ClozeButton = ({ noteId }: { noteId: number }) => {
  const editor = useBlockNoteEditor();
  const Components = useComponentsContext()!;
  const { setOpen } = useExercisesPanel();

  const create = () => {
    const { $from, $to } = editor.prosemirrorState.selection;
    const block = editor.getTextCursorPosition().block;
    const language =
      block.type === "codeBlock" ? String((block.props as { language?: string }).language) : "";

    const text = clozeFromSelection($from, $to, language);
    if (!text) return;

    startExerciseDraft(noteId, { type: "cloze", front: text });
    setOpen(true);
  };

  return (
    <Components.FormattingToolbar.Button
      className="bn-button"
      label="Lacuna"
      mainTooltip="Criar lacuna"
      secondaryTooltip="Exercício com o trecho escondido"
      icon={<SpaceBarRoundedIcon sx={{ fontSize: 18 }} />}
      onClick={create}
    />
  );
};
