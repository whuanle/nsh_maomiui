import type { DesignKit } from "maomi-ui";

/** Shared defaults for existing controls, native dialogs, page changes and conditional content. */
export const softFade: DesignKit = {
  name: "soft-fade",
  transitions: { control: 150, page: "fade", dialog: "fade", preset: "fade", enter: 240, exit: 160 },
};
