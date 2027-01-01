// Generated from CarouselPagination.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const gallery = { maxWidth: 520, gap: 14 } as const;
export const slides = { height: 92 } as const;
export const item = { width: "100%" } as const;
export const tile = () => ({ flex: 1, gap: 8, padding: 14, backgroundColor: token("secondary"), borderRadius: 10, justifyContent: "center", alignItems: "center" } as const);
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const step = () => ({ minWidth: 38, height: 36, paddingHorizontal: 10, justifyContent: "center", alignItems: "center", borderRadius: 8, backgroundColor: token("secondary") } as const);
export const indicator = () => ({ height: 3, bottom: -3, backgroundColor: token("primary") } as const);
