// Generated from GridItem.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const tile = () => ({ padding: 12, alignItems: "center", justifyContent: "center", backgroundColor: token("secondary"), borderRadius: 8 } as const);
export const accent = () => ({ color: token("primary"), fontWeight: "600" } as const);
export const feature = () => ({ padding: 12, borderRadius: 8, borderWidth: 1, borderColor: token("primary") } as const);
