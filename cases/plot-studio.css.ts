// Generated from plot-studio.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography, type useTheme } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" } as const;
export const card = (theme: ReturnType<typeof useTheme>) => ({ padding: theme.metrics.panel, gap: 10, borderWidth: 1, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base, borderRadius: 10 } as const);
export const title = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.subtitle.fontSize, lineHeight: typography.subtitle.lineHeight, fontWeight: "600", color: theme.tokens.text } as const);
export const note = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.textSecondary } as const);
export const plotBusiness = { gap: 12 } as const;
export const marker = { width: 6 } as const;
export const itemsStretch = { alignItems: "stretch" } as const;
export const seriesValue = () => ({ color: token("chart-1") } as const);
export const stack = { gap: 5, marginTop: 10 } as const;
export const fill = { flex: 1 } as const;
export const plotTable = { height: 160 } as const;
export const plotGaps = (theme: ReturnType<typeof useTheme>) => ({ color: theme.tokens.danger } as const);
export const plotStudio = { gap: 14 } as const;
