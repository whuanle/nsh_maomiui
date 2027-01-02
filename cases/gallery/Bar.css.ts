// Generated from Bar.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const sample = { width: "100%", gap: 12 } as const;
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
export const axis = () => ({ color: token("muted-foreground"), fontSize: 12, padding: 5 } as const);
export const plot = { height: 208, marginLeft: 42, marginRight: 12, marginTop: 10, marginBottom: 28 } as const;
export const grid = "stroke-border";
export const bar = "fill-chart-1";
export const night = "fill-chart-2";
export const dayKey = () => ({ color: token("chart-1") } as const);
export const nightKey = () => ({ color: token("chart-2") } as const);
export const ranking = { height: 180, marginLeft: 64, marginRight: 18 } as const;
