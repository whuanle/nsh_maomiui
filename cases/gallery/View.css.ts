// Generated from View.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const frame = () => ({ gap: 10, padding: 14, backgroundColor: token("secondary"), borderRadius: 8, alignItems: "flex-start" } as const);
export const horizontal = { flexDirection: "row" } as const;
export const vertical = { flexDirection: "column" } as const;
export const tile = () => ({ paddingHorizontal: 20, paddingVertical: 10, backgroundColor: token("primary"), borderRadius: 6 } as const);
export const letter = () => ({ color: token("primary-foreground"), fontWeight: "600" } as const);
export const flex = () => ({ flexDirection: "row", gap: 8, padding: 12, borderWidth: 1, borderColor: token("border"), borderRadius: 8, maxWidth: 420 } as const);
export const wrap = { flexWrap: "wrap" } as const;
export const auto = () => ({ flexShrink: 1, padding: 8, backgroundColor: token("secondary"), borderRadius: 6 } as const);
