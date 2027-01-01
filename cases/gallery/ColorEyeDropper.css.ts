// Generated from ColorEyeDropper.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const field = { width: "100%", maxWidth: 420, gap: 12 } as const;
export const tile = () => ({ padding: 12, alignItems: "center", justifyContent: "center", backgroundColor: token("secondary"), borderRadius: 8 } as const);
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
export const disabled = "disabled:opacity-50";
