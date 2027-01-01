// Generated from editor-studio.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 7 } as const;
export const muted = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: token("muted-foreground") } as const);
export const studio = () => ({ gap: 12, flex: 1, minHeight: 460, padding: 16, backgroundColor: token("background") } as const);
export const fill = { flex: 1 } as const;
export const content = { flex: 1, gap: 12 } as const;
export const subtitle = () => ({ fontSize: typography.subtitle.fontSize, lineHeight: typography.subtitle.lineHeight, color: token("foreground"), flex: 1, minWidth: 100, numberOfLines: 1 } as const);
export const scroll = () => ({ flex: 1, backgroundColor: token("card") } as const);
export const scrollContent = { padding: 20 } as const;
export const status = { numberOfLines: 1, textOverflow: "ellipsis-middle" } as const;
export const message = { fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, numberOfLines: 2 } as const;
