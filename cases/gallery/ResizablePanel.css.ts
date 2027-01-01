// Generated from ResizablePanel.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 } as const;
export const panels = { height: 138 } as const;
export const pane = { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 } as const;
export const note = () => ({ color: token("muted-foreground"), fontSize: 13, lineHeight: 20 } as const);
