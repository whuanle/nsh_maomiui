// Generated from desktop-tools.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography, type useTheme } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
export const card = (theme: ReturnType<typeof useTheme>) => ({ width: "100%", padding: theme.metrics.panel, gap: 12, backgroundColor: theme.tokens.base, borderWidth: 1, borderColor: theme.tokens.border, borderRadius: 10 } as const);
export const title = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.subtitle.fontSize, lineHeight: typography.subtitle.lineHeight, fontWeight: "600", color: theme.tokens.text } as const);
export const note = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.textSecondary } as const);
export const section = { width: "100%", flexDirection: "column", alignItems: "stretch", gap: 12 } as const;
export const grow = { flexGrow: 1 } as const;
export const deviceName = { flex: 1, minWidth: 180 } as const;
export const toolCard = () => ({ padding: 12, borderRadius: 10, gap: 14, backgroundColor: token("muted") } as const);
export const content = { flex: 1, minWidth: 168, gap: 6 } as const;
export const field = { minWidth: 140, gap: 4 } as const;
export const preview = { minHeight: 172 } as const;
export const overlay = () => ({ position: "absolute", right: 12, bottom: 12, padding: 6, maxWidth: "98%", borderRadius: 10, backgroundColor: token("card"), borderColor: token("border"), borderWidth: 1, boxShadow: "0 4px 16px #10204024" } as const);
