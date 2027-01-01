// Generated from Note.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const content = { flex: 1, gap: 10 } as const;
export const fill = { flex: 1 } as const;
export const linkField = { flex: 1, minWidth: 160 } as const;
export const foreground = () => ({ color: token("foreground") } as const);
export const selection = { backgroundColor: "#818cf866" } as const;
export const cursor = () => ({ backgroundColor: token("primary") } as const);
export const muted = () => ({ color: token("muted-foreground") } as const);
export const heading = { lineHeight: 38, fontWeight: "700" } as const;
export const paragraph = { marginVertical: 4 } as const;
export const bold = { fontWeight: "700" } as const;
export const italic = { fontStyle: "italic" } as const;
export const link = () => ({ color: token("primary"), textDecorationLine: "underline" } as const);
export const note = () => ({ flex: 1, backgroundColor: token("card"), borderRadius: 8, borderWidth: 1, borderColor: token("border") } as const);
