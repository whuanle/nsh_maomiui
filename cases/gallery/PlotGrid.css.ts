// Generated from PlotGrid.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const sample = { width: "100%", gap: 12 } as const;
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
export const axis = () => ({ color: token("muted-foreground"), fontSize: 12, padding: 5 } as const);
export const plot = { height: 208, marginLeft: 42, marginRight: 12, marginTop: 10, marginBottom: 28 } as const;
export const grid = "stroke-border";
export const line = "stroke-chart-1 stroke-2";
export const dots = "size-2 bg-chart-1 border border-card rounded-full";
export const threshold = { strokeDasharray: "5 4" } as const;
export const limit = "stroke-chart-5 stroke-2";
export const readout = () => ({ color: token("foreground"), fontWeight: "500" } as const);
