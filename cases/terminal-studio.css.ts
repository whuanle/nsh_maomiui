// Generated from terminal-studio.css by node scripts/check-gallery.mjs --write.
import { typography, type useTheme } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
export const caption = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.textSecondary } as const);
export const panel = (theme: ReturnType<typeof useTheme>) => ({ flexDirection: "column", flex: 1, minWidth: 0, padding: 12, gap: 10, borderRadius: 12, backgroundColor: theme.tokens.base, borderWidth: 1 } as const);
export const fill = { flex: 1 } as const;
export const rounded = { padding: 10, borderRadius: 8, height: 318, overflow: "hidden" } as const;
export const overlay = (theme: ReturnType<typeof useTheme>) => ({ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: theme.tokens.base, gap: 8 } as const);
export const body = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.text } as const);
export const commandField = { flex: 1, minWidth: 120 } as const;
export const input = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.text, placeholderColor: theme.tokens.textSecondary, borderWidth: 1, borderRadius: theme.tokens.radiusControl, paddingHorizontal: 8, paddingVertical: 6 } as const);
export const terminalStudio = { gap: 12 } as const;
export const terminalBody = { flexDirection: "row", gap: 10 } as const;
