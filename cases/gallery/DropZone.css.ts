// Generated from DropZone.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const field = { width: "100%", maxWidth: 420, gap: 12 } as const;
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const tile = () => ({ padding: 12, alignItems: "center", justifyContent: "center", backgroundColor: token("secondary"), borderRadius: 8 } as const);
export const frame = () => ({ gap: 12, padding: 12, borderWidth: 1, borderColor: token("border"), borderRadius: 8 } as const);
export const accent = () => ({ color: token("primary"), fontWeight: "600" } as const);
