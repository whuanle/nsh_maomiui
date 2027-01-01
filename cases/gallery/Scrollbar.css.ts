// Generated from Scrollbar.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const layout = { flexDirection: "row", maxWidth: 430, height: 212, gap: 8 } as const;
export const viewport = { flex: 1 } as const;
export const line = { height: 36, justifyContent: "center" } as const;
export const track = () => ({ width: 10, backgroundColor: token("secondary"), borderRadius: 5 } as const);
export const thumb = () => ({ backgroundColor: token("primary"), borderRadius: 5 } as const);
