// Generated from Scroll.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
export const viewport = () => ({ height: 162, borderWidth: 1, borderColor: token("border"), borderRadius: 8 } as const);
export const line = { height: 40, justifyContent: "center", paddingHorizontal: 14 } as const;
export const strip = { height: 82 } as const;
export const items = { flexDirection: "row", gap: 10 } as const;
export const tile = () => ({ width: 144, height: 72, backgroundColor: token("secondary"), borderRadius: 8, justifyContent: "center", alignItems: "center" } as const);
