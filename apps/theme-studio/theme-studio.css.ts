// Generated from theme-studio.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography } from "maomi-ui";
export const card = () => ({ padding: 16, borderWidth: 1, borderColor: token("border"), backgroundColor: token("card"), borderRadius: 14, gap: 12 } as const);
export const controls = { gap: 12 } as const;
export const fill = { flex: 1 } as const;
export const options = { gap: 10 } as const;
export const gradientControls = { gap: 9 } as const;
export const gradientPreview = () => ({ height: 44, borderRadius: 8, backgroundColor: token("secondary") } as const);
export const title = () => ({ fontSize: typography.heading.fontSize, lineHeight: typography.heading.lineHeight, fontWeight: "700", color: token("foreground"), flexGrow: 1 } as const);
export const toolbarField = { flex: 1, minWidth: 146, maxWidth: 280 } as const;
export const actions = { flexDirection: "row", alignItems: "flex-start", gap: 14, flexWrap: "wrap" } as const;
export const settings = { width: 424, maxWidth: "100%" } as const;
export const content = { flex: 1, minWidth: 300, gap: 12 } as const;
