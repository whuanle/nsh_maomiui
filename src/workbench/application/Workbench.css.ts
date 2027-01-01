// Generated from Workbench.css by node scripts/check-gallery.mjs --write.
import { typography, type useTheme } from "maomi-ui";
export const scroll = (theme: ReturnType<typeof useTheme>) => ({ flex: 1, backgroundColor: theme.tokens.canvas } as const);
export const scrollContent = { flexGrow: 1, gap: 12 } as const;
export const actions = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
export const header = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 } as const;
export const heading = { flexGrow: 1, flexBasis: 240, gap: 2 } as const;
export const title = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.heading.fontSize, lineHeight: typography.heading.lineHeight, fontWeight: "700", color: theme.tokens.text } as const);
export const muted = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.textSecondary } as const);
export const itemsFlexStart = { alignItems: "flex-start" } as const;
export const kpi = (theme: ReturnType<typeof useTheme>) => ({ paddingVertical: theme.metrics.paddingX.medium, flexGrow: 1, maxWidth: "100%", gap: 4, borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base } as const);
export const kpiHeader = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4 } as const;
export const kpiTitle = (theme: ReturnType<typeof useTheme>) => ({ flexGrow: 1, fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, fontWeight: "600", color: theme.tokens.textSecondary } as const);
export const kpiValue = (theme: ReturnType<typeof useTheme>) => ({ fontWeight: "700", color: theme.tokens.text } as const);
export const row = { flexDirection: "row", alignItems: "center", gap: 4 } as const;
export const kpiCaption = (theme: ReturnType<typeof useTheme>) => ({ flex: 1, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: theme.tokens.textSecondary } as const);
export const tablePanel = (theme: ReturnType<typeof useTheme>) => ({ paddingHorizontal: theme.metrics.paddingX.medium, paddingVertical: 8, backgroundColor: theme.tokens.base, borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border } as const);
