// Generated from plot-explorer.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography, type useTheme } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" } as const;
export const ink = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: token("muted-foreground") } as const);
export const panel = (theme: ReturnType<typeof useTheme>) => ({ minWidth: 0, backgroundColor: theme.tokens.base, borderColor: theme.tokens.border, borderRadius: 12, borderWidth: 1, gap: 5 } as const);
export const title = () => ({ fontSize: typography.subtitle.fontSize, lineHeight: typography.subtitle.lineHeight, fontWeight: "600", color: token("foreground") } as const);
export const pair = { gap: 12 } as const;
export const axisText = () => ({ fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: token("muted-foreground"), padding: 4 } as const);
export const grow = { flexGrow: 1 } as const;
export const plotVolume = { textAlign: "center" } as const;
export const plotBrushCount = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, fontWeight: "600", color: token("foreground") } as const);
export const plotScatter = { height: 150, marginLeft: 40, marginTop: 12, marginBottom: 28, marginRight: 14 } as const;
export const strokeBorder = "stroke-border";
export const dot = "fill-chart-1 stroke-card stroke-1";
export const plotShifts = { height: 158 } as const;
export const distribution = { height: 164 } as const;
export const region = { height: 208 } as const;
