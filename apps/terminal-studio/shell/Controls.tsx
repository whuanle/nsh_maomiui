import { colorScheme, token } from "nsh";
import { Button as Press } from "nsh/base";
import { Svg, Text, Tooltip } from "maomi-ui";

export const row = { flexDirection: "row", alignItems: "center" } as const;
export const ring = "focus-visible:outline-2! focus-visible:outline-ring!";
export const dark = () => colorScheme() === "dark";
export const muted = () => token("muted-foreground");
export const label = () => ({ fontSize: 12, lineHeight: 17, color: muted(), numberOfLines: 1 });
const paths = {
  side: "M3 4h18v16H3zM9 4v16",
  terminal: "M4 5l7 7-7 7m9 0h7",
  local: "M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM8 21h8M12 18v3M6 8l3 3-3 3m5 0h5",
  server: "M5 3h14q2 0 2 2v4q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM5 13h14q2 0 2 2v4q0 2-2 2H5q-2 0-2-2v-4q0-2 2-2Zm2-6h.5M7 17h.5",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  enter: "M20 5v10H4m6-6-6 6 6 6",
  plus: "M5 12h14M12 5v14",
  close: "M6 6l12 12M18 6 6 18",
  minus: "M5 12h14",
  find: "M17 10.5a6.75 6.75 0 1 1-13.5 0 6.75 6.75 0 1 1 13.5 0ZM15 15.5l6 6",
  split: "M3 4h18v16H3zM12 4v16M6.5 10l2 2-2 2m11-4-2 2 2 2",
  clear: "M3 14 14 3l7 7-11 11H9zM8 9l7 7m-5 5h11",
  palette: "M12 3a9 9 0 1 0 0 18h1a1.8 1.8 0 0 0 1.5-2.9 2 2 0 0 1 1.7-3.1H18c2.1 0 3-1.5 3-3.5A9 9 0 0 0 12 3ZM7 12h.5M9 8h.5m3.5-1h.5m3 3h.5",
  edit: "M4 16 16 4a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1ZM14 6l4 4",
  save: "M5 4q0-1 2-1h10q2 0 2 1v17l-7-5-7 5Z",
  disconnect: "M3 3l18 18M4 15l5-5m5 5-5 5H4v-5ZM10 7l3-3h6v6l-2 2M4 20l-2 2m17-18 2-2",
  restart: "M20 10a8 8 0 1 0 0 5M20 4v6h-6",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z",
  copy: "M9 8h12v13H9zM5 16H3V3h12v1",
  bolt: "M14 2 4 14h7l-1 8 10-12h-7Z",
  key: "M14 15a6 6 0 1 0-5-5L3 16v5h5v-3h3l3-3Zm2-7h.5",
  grid: "M3 4h18v16H3zM3 10h18M10 4v16",
};
export type Glyph = keyof typeof paths;

export function Icon(p: { name: Glyph; size?: number; color?: string }) {
  return <Svg alt="" fadeDuration={0} style={{ width: p.size ?? 17, height: p.size ?? 17 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="' +
      (p.color ?? token("foreground")) + '" d="' + paths[p.name] + '"/></svg>'} />;
}

export function Tool(p: {
  id: string; icon: Glyph; title: string; text?: string; small?: boolean; primary?: boolean;
  active?: boolean; disabled?: boolean; press: () => void;
}) {
  const ink = () => token(p.primary ? "primary-foreground" : p.active ? "primary" : p.text ? "foreground" : "muted-foreground");
  return <Press testID={p.id} class={ring} accessibilityLabel={p.title} tooltip={<Tooltip label={p.title} />}
    disabled={p.disabled} selected={p.active} onPress={p.press}
    style={{ ...row, justifyContent: "center", gap: 7, height: p.small ? 25 : 32,
      width: p.text ? undefined : p.small ? 25 : 32, paddingHorizontal: p.text ? 11 : 0, borderRadius: 6,
      opacity: p.disabled ? 0.4 : 1, backgroundColor: p.primary ? token("primary") : p.active ? token("accent") : "transparent" }}
    hoverStyle={p.primary ? { opacity: 0.85 } : { backgroundColor: token("secondary") }}>
    <Icon name={p.icon} size={p.small ? 14 : 17} color={ink()} />
    <If when={p.text}><Text style={{ color: ink(), fontWeight: "500", fontSize: 13 }}>{p.text}</Text></If>
  </Press>;
}
