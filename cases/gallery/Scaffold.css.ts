// Generated from Scaffold.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const center = { alignItems: "center", justifyContent: "center", gap: 10, padding: 12 } as const;
export const tile = () => ({ padding: 12, alignItems: "center", justifyContent: "center", backgroundColor: token("secondary"), borderRadius: 8 } as const);
export const shell = () => ({ height: 210, borderWidth: 1, borderColor: token("border"), borderRadius: 8 } as const);
