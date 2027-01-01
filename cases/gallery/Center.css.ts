// Generated from Center.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const frame = () => ({ gap: 12, padding: 12, borderWidth: 1, borderColor: token("border"), borderRadius: 8 } as const);
export const tile = () => ({ padding: 12, alignItems: "center", justifyContent: "center", backgroundColor: token("secondary"), borderRadius: 8 } as const);
export const box = { height: 190 } as const;
