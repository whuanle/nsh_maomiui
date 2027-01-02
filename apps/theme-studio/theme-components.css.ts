// Generated from theme-components.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const editor = { gap: 10 } as const;
export const row = { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" } as const;
export const grow = { flex: 1, minWidth: 114 } as const;
export const tools = { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 } as const;
export const group = () => ({ gap: 7, borderTopWidth: 1, borderColor: token("border"), paddingTop: 10 } as const);
