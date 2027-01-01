// Generated from ExampleCard.css by node scripts/check-gallery.mjs --write.
import { type useTheme } from "maomi-ui";
export const examples = { gap: 14 } as const;
export const card = (theme: ReturnType<typeof useTheme>) => ({ padding: theme.metrics.panel, gap: 14, minWidth: 0, borderRadius: 10, borderWidth: 1, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base } as const);
export const heading = (theme: ReturnType<typeof useTheme>) => ({ color: theme.tokens.text, fontWeight: "600" } as const);
