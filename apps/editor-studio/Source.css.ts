// Generated from Source.css by node scripts/check-gallery.mjs --write.
import { token } from "nsh";
import { typography } from "maomi-ui";
export const content = { flex: 1, gap: 10 } as const;
export const fill = { flex: 1 } as const;
export const muted = () => ({ fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: token("muted-foreground") } as const);
export const selection = { backgroundColor: "#818cf866" } as const;
export const codeContent = { paddingVertical: 14 } as const;
export const cursor = () => ({ backgroundColor: token("primary") } as const);
