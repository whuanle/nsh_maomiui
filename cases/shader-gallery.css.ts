// Generated from shader-gallery.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography, type useTheme } from "maomi-ui";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
export const frame = { height: 240, borderRadius: 12, overflow: "hidden" } as const;
export const body = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: token("foreground") } as const);
export const shaderGallery = (theme: ReturnType<typeof useTheme>) => ({ gap: theme.metrics.panel } as const);
export const heading = () => ({ fontSize: typography.heading.fontSize, lineHeight: typography.heading.lineHeight, color: token("foreground"), flex: 1 } as const);
export const overlayText = { padding: 18, color: "#ffffff" } as const;
export const fill = { flex: 1 } as const;
export const panel = (theme: ReturnType<typeof useTheme>) => ({ gap: 12, padding: theme.metrics.panel, backgroundColor: token("card"), borderWidth: 1, borderColor: token("border"), borderRadius: 10 } as const);
export const search = { flex: 1, minWidth: 140 } as const;
export const shaderNote = () => ({ fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, color: token("muted-foreground") } as const);
