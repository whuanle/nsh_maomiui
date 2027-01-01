// Generated from controls-input.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography, type useTheme } from "maomi-ui";
export const actions = { flexDirection: "row", flexWrap: "wrap", gap: 6 } as const;
export const summary = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: token("foreground") } as const);
export const panel = (theme: ReturnType<typeof useTheme>) => ({ padding: theme.metrics.panel, gap: 10, borderWidth: 1, borderColor: token("border"), backgroundColor: token("card"), borderRadius: 8 } as const);
export const inputRow = { flexDirection: "row", gap: 12, flexWrap: "wrap" } as const;
export const row = { flexDirection: "row", alignItems: "center", gap: 12 } as const;
