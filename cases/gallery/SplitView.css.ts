// Generated from SplitView.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
export const split = () => ({ height: 156, borderWidth: 1, borderColor: token("border"), borderRadius: 8, overflow: "hidden" } as const);
export const sidebar = () => ({ flex: 1, gap: 8, padding: 12, backgroundColor: token("secondary") } as const);
export const detail = { flex: 1, padding: 16, justifyContent: "center", gap: 10 } as const;
export const column = () => ({ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: token("secondary") } as const);
