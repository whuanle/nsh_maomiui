// Generated from Skeleton.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const field = { width: "100%", maxWidth: 420, gap: 12 } as const;
export const profile = { flexDirection: "row", gap: 14, alignItems: "center", minHeight: 64 } as const;
export const bio = { flex: 1, gap: 8 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
