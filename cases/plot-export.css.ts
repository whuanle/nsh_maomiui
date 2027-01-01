// Generated from plot-export.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography } from "maomi-ui";
export const stack = { gap: 6 } as const;
export const actions = { flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" } as const;
export const muted = () => ({ fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: token("muted-foreground") } as const);
export const caption = () => ({ fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: token("foreground"), fontFamily: "monospace", padding: 10, backgroundColor: token("muted"), borderRadius: 6 } as const);
