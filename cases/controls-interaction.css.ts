// Generated from controls-interaction.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography, type useTheme } from "maomi-ui";
export const panel = (theme: ReturnType<typeof useTheme>) => ({ padding: theme.metrics.panel, gap: 10, borderWidth: 1, borderColor: token("border"), backgroundColor: token("card"), borderRadius: token("radius") } as const);
export const body = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: token("foreground") } as const);
export const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 } as const;
export const svg = { width: 52, backgroundColor: "#e0f2fe" } as const;
export const responsiveSvg = { width: "70%", maxWidth: 240 } as const;
export const landscape = { width: "100%" } as const;
export const activity = { height: 148 } as const;
export const scrollContent = { gap: 6 } as const;
