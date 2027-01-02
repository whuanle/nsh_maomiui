// Generated from glass.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const svg = { width: 21, height: 21 } as const;
export const glass = () => ({ padding: 14, backgroundColor: token("card"), gap: 14, borderRadius: 18 } as const);
export const surface = { height: 380, borderRadius: 24, overflow: "hidden", backgroundColor: "#454a9e", alignItems: "center" } as const;
export const backdrop = { position: "absolute", width: "100%", height: "100%" } as const;
export const inset = { width: "100%", maxWidth: 504, padding: 20, flex: 1, justifyContent: "space-between" } as const;
export const heading = { flexDirection: "row", alignItems: "center", justifyContent: "space-between" } as const;
export const stage = { flexDirection: "row", flex: 1, gap: 10, paddingVertical: 10 } as const;
export const title = { letterSpacing: 3, fontSize: 12, fontWeight: "700", color: "#ffffff" } as const;
export const glassPanel = { alignSelf: "center", padding: 20, gap: 7, flexShrink: 1, width: "68%", maxWidth: 244 } as const;
export const eyebrow = { fontWeight: "600", fontSize: 13 } as const;
export const reading = { fontSize: 40, fontWeight: "600" } as const;
export const label = { fontSize: 16 } as const;
export const actions = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const column = { width: 184 } as const;
export const settings = { flexDirection: "row", gap: 20, flexWrap: "wrap" } as const;
export const field = { flexGrow: 1, flexBasis: 142 } as const;
export const foreground = () => ({ color: token("foreground") } as const);
