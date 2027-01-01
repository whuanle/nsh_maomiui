// Generated from AdaptiveLayout.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const paper = () => ({ gap: 10, padding: 16, backgroundColor: token("secondary"), borderRadius: 8 } as const);
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const narrow = { width: 280, maxWidth: "100%" } as const;
export const wide = { width: "100%" } as const;
