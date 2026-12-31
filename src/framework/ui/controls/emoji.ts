import { withComponentStyles } from "../design/component-styles";
import { EmojiPicker as NativeEmojiPicker } from "nsh/base";

export const EmojiPicker = withComponentStyles("EmojiPicker", NativeEmojiPicker,
  "searchBarClass", "searchClass", "listClass", "rowClass", "itemClass", "groupClass");
export type { EmojiPickerProps, EmojiPickerRef, EmojiEntry, EmojiGroupId, EmojiSkinTone } from "nsh/base";
