// Generated from plot-wall.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography, type useTheme } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" } as const;
export const card = (theme: ReturnType<typeof useTheme>) => ({ gap: 8, borderWidth: 1, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base, borderRadius: 10 } as const);
export const heading = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.subtitle.fontSize, lineHeight: typography.subtitle.lineHeight, fontWeight: "600", color: theme.tokens.text } as const);
export const note = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.textSecondary } as const);
export const grid = { gap: 10 } as const;
export const pair = { alignItems: "stretch", flexGrow: 1, flexBasis: 340 } as const;
export const grow = { flexGrow: 1 } as const;
export const itemsStretch = { alignItems: "stretch" } as const;
export const primaryValue = () => ({ color: token("chart-1") } as const);
export const secondaryValue = () => ({ color: token("chart-2") } as const);
export const actions = { flexDirection: "row", flexWrap: "wrap" } as const;
export const stack = { flexGrow: 1, gap: 4 } as const;
export const scrollContent = { gap: 8 } as const;
export const title = (theme: ReturnType<typeof useTheme>) => ({ fontWeight: "600", color: theme.tokens.text } as const);
