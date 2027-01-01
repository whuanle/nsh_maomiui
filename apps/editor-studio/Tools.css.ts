// Generated from Tools.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const svg = { pointerEvents: "none" } as const;
export const background = () => ({ width: 1, height: 17, backgroundColor: token("border"), marginHorizontal: 3 } as const);
export const toolButton = { height: 30, minWidth: 30, gap: 6, flexDirection: "row", justifyContent: "center", alignItems: "center", borderRadius: 6 } as const;
export const label = { fontSize: 13 } as const;
export const toggleHover = () => ({ backgroundColor: token("secondary") } as const);
export const fill = { flex: 1 } as const;
