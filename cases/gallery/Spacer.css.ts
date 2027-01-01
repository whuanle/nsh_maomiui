// Generated from Spacer.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const track = () => ({ flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 8, backgroundColor: token("secondary") } as const);
export const cell = () => ({ padding: 10, borderRadius: 6, backgroundColor: token("card") } as const);
export const column = () => ({ padding: 12, backgroundColor: token("secondary"), borderRadius: 8 } as const);
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
