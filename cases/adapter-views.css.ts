// Generated from adapter-views.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography, type useTheme } from "maomi-ui";
export const panel = (theme: ReturnType<typeof useTheme>) => ({ gap: 10, padding: theme.metrics.panel, borderWidth: 1, borderColor: theme.tokens.border, borderRadius: theme.tokens.radiusControl, backgroundColor: theme.tokens.base } as const);
export const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 } as const;
export const body = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.text } as const);
export const adapterEditor = () => ({ height: 108, borderWidth: 1, borderColor: token("border") } as const);
export const adapterDiff = { height: 130 } as const;
export const adapterPlot = { height: 126, marginBottom: 24 } as const;
export const bar = "fill-chart-1";
export const inset = { flex: 1, padding: 18, justifyContent: "flex-end" } as const;
export const surface = () => ({ gap: 12, padding: 16, backgroundColor: token("card"), borderRadius: 10 } as const);
export const canvasProgress = { width: 160, height: 16 } as const;
export const colorSwatch = { width: 30, height: 30, borderRadius: 6 } as const;
export const colorSwatchSelected = () => ({ borderWidth: 3, borderColor: token("foreground") } as const);
