// Generated from TitleBar.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const stack = { gap: 12 } as const;
export const center = { alignItems: "center", justifyContent: "center", gap: 10, padding: 12 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
export const bar = () => ({ height: 48, paddingHorizontal: 16, backgroundColor: token("secondary"), justifyContent: "center" } as const);
