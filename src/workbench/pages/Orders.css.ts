// Generated from Orders.css by node scripts/check-gallery.mjs --write.
import { typography, type useTheme } from "maomi-ui";
export const stack = { flexGrow: 1, gap: 12 } as const;
export const ordersDataTable = { flex: 1, minWidth: 0 } as const;
export const body = { fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight } as const;
export const selection = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.text } as const);
export const muted = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: theme.tokens.textSecondary } as const);
export const splitRow = { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
export const status = (theme: ReturnType<typeof useTheme>) => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: theme.tokens.textSecondary } as const);
