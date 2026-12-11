"use client";

import {
  FormattingToolbar,
  FormattingToolbarController,
  getFormattingToolbarItems,
} from "@blocknote/react";
import { useMediaQuery } from "@mui/material";

/** Left out on phones, where the full toolbar is wider than the screen. Keys are BlockNote's. */
const PHONE_HIDDEN = new Set([
  "textAlignLeftButton",
  "textAlignCenterButton",
  "textAlignRightButton",
  "nestBlockButton",
  "unnestBlockButton",
]);

/**
 * BlockNote's formatting toolbar (shown over selected text). Phones get the writing essentials:
 * block type, bold, italic, underline, strike, color and link; alignment and indentation stay on
 * larger screens.
 */
export const EditorToolbar = () => {
  const phone = useMediaQuery("(max-width: 599.95px)");

  return (
    <FormattingToolbarController
      formattingToolbar={() => (
        <FormattingToolbar>
          {getFormattingToolbarItems().filter(
            (item) => !(phone && PHONE_HIDDEN.has(String(item.key))),
          )}
        </FormattingToolbar>
      )}
    />
  );
};
