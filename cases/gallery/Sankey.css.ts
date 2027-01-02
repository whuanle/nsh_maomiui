// Generated from Sankey.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const sample = { width: "100%", gap: 12 } as const;
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const label = "text-foreground font-bold";
export const muted = "text-muted-foreground";
export const flow = { height: 192, marginHorizontal: 56, marginTop: 42, marginBottom: 12 } as const;
export const readout = () => ({ color: token("foreground"), fontWeight: "500" } as const);
