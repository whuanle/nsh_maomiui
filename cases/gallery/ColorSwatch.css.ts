// Generated from ColorSwatch.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const field = { width: "100%", maxWidth: 420, gap: 12 } as const;
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const swatch = { width: 42, height: 42, borderRadius: 8 } as const;
export const selected = () => ({ borderWidth: 3, borderColor: token("foreground") } as const);
