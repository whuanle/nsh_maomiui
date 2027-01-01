// Generated from Text.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
export const scale = { gap: 8 } as const;
export const role = () => ({ width: 86, color: token("muted-foreground"), fontSize: 12 } as const);
export const preview = { maxWidth: 320, gap: 10, alignItems: "flex-start" } as const;
export const truncated = { numberOfLines: 1, textOverflow: "ellipsis" } as const;
