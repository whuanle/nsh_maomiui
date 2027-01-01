// Generated from plot-controller.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
export const plotControl = () => ({ gap: 10, flexDirection: "column", alignItems: "stretch", padding: 14, borderRadius: 10, borderWidth: 1, backgroundColor: token("card") } as const);
export const title = () => ({ fontSize: typography.subtitle.fontSize, lineHeight: typography.subtitle.lineHeight, color: token("foreground"), fontWeight: "600" } as const);
export const muted = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: token("muted-foreground") } as const);
export const itemsStretch = { alignItems: "stretch" } as const;
export const field = { flexGrow: 1, minWidth: 138 } as const;
export const body = { fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight } as const;
