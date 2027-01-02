// Generated from theme-styles.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const stack = { gap: 10 } as const;
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 } as const;
export const fill = { flex: 1, minWidth: 106 } as const;
export const between = { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 } as const;
export const group = { gap: 7 } as const;
export const rule = () => ({ borderTopWidth: 1, borderColor: token("border"), paddingTop: 9, gap: 8 } as const);
export const heading = () => ({ fontSize: 13, lineHeight: 18, fontWeight: "600", color: token("foreground") } as const);
export const hint = () => ({ fontSize: 12, lineHeight: 17, color: token("muted-foreground") } as const);
export const warning = () => ({ fontSize: 12, lineHeight: 18, color: token("destructive") } as const);
export const tiles = { flexDirection: "row", flexWrap: "wrap", gap: 5 } as const;
