// Generated from FindBar.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 } as const;
export const muted = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: token("muted-foreground") } as const);
export const queryField = { minWidth: 112, flex: 1 } as const;
