// Generated from theme-preview.css by node scripts/check-gallery.mjs --write.
import { type useTheme } from "maomi-ui";
export const row = { flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" } as const;
export const label = (theme: ReturnType<typeof useTheme>) => ({ fontSize: 13, color: theme.tokens.text } as const);
export const panel = { padding: 16, borderRadius: 16, borderWidth: 1 } as const;
export const grow = { flexGrow: 1 } as const;
export const inset = { minHeight: 172, padding: 18, justifyContent: "center", overflow: "hidden" } as const;
export const image = { position: "absolute", width: "100%", height: "100%" } as const;
export const glassSurface = { padding: 18, gap: 8, maxWidth: 380 } as const;
export const title = { fontSize: 28, lineHeight: 36, fontWeight: "700" } as const;
export const motionView = { gap: 5 } as const;
export const help = { fontSize: 12 } as const;
export const description = { fontSize: 12, lineHeight: 18 } as const;
