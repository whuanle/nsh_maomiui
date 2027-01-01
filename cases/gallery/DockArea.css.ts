// Generated from DockArea.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
export const accent = () => ({ color: token("primary"), fontWeight: "600" } as const);
export const center = { alignItems: "center", justifyContent: "center", gap: 10, padding: 12 } as const;
export const dock = { height: 214 } as const;
export const tab = { width: 94, height: 38, alignItems: "center", justifyContent: "center" } as const;
export const bar = () => ({ height: 38, backgroundColor: token("secondary") } as const);
export const divider = () => ({ backgroundColor: token("border") } as const);
