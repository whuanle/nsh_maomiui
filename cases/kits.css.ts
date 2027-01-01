// Generated from kits.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const kits = () => ({ padding: 20, gap: 18, borderRadius: 20, backgroundColor: token("card") } as const);
export const title = () => ({ color: token("foreground"), fontWeight: "600", fontSize: 20 } as const);
export const surface = () => ({ padding: 16, backgroundColor: token("secondary"), borderRadius: 12 } as const);
export const label = () => ({ fontSize: 16, color: token("foreground") } as const);
export const foreground = () => ({ color: token("foreground") } as const);
