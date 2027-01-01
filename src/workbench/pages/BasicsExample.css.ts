// Generated from BasicsExample.css by node scripts/check-gallery.mjs --write.
import { typography, type useTheme } from "maomi-ui";
export const panel = (theme: ReturnType<typeof useTheme>) => ({ minWidth: 240, flex: 1, gap: 12, padding: theme.metrics.panel, borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base } as const);
export const cards = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
export const cardTitle = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.subtitle.fontSize, lineHeight: typography.subtitle.lineHeight, fontWeight: "600", color: theme.tokens.text } as const);
export const identity = { flexDirection: "row", alignItems: "center", gap: 8 } as const;
export const body = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.text } as const);
export const muted = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.textSecondary } as const);
export const rtl = { direction: "rtl", flexDirection: "row", alignItems: "center", gap: 8 } as const;
export const focusHint = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: theme.tokens.textSecondary } as const);
export const contactMethods = { flexDirection: "row", flexWrap: "wrap", gap: 16 } as const;
export const validMessage = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.accent } as const);
