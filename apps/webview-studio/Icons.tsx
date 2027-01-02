import { token } from "nsh";
import { Button as Press } from "nsh/base";
import { Svg, Text, Tooltip, View } from "maomi-ui";
import icon from "./icon.svg";

export const row = { flexDirection: "row", alignItems: "center" } as const;
export const ring = "focus-visible:outline-2! focus-visible:outline-ring!";
const paths = {
  tabs: "M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9 4v16M5.7 8h.7m-.7 4h.7",
  home: "M3.5 10 12 3l8.5 7v9a1 1 0 0 1-1 1H15v-7H9v7H4.5a1 1 0 0 1-1-1Z",
  back: "M21 12H3m8-8-8 8 8 8",
  forward: "M3 12h18m-8-8 8 8-8 8",
  refresh: "M20 10a8.5 8.5 0 1 0-.3 5.5M20 4v6h-6",
  external: "M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5M11 13 21 3m-7 0h7v7",
  star: "m12 2.6 3 6.1 6.8 1-4.9 4.7 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-4.9-4.7 6.8-1Z",
  favorites: "m10 2 2.5 6 6.5.7-4.7 4.4M13 17l-3-1.4-5.2 2.9 1-5.9L1.5 8.7l6-.7ZM16 13h6m-6 4h6m-6 4h6",
  history: "M3 11a9 9 0 1 1 1 6M3 5v6h6M12 7v5l3.8 2.1",
  copy: "M9 8h11v13H9zM5 16H4V3h11v1",
  plus: "M4 12h16M12 4v16",
  close: "M5 5l14 14M19 5 5 19",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  more: "M4 12h.25M12 12h.25M20 12h.25",
  globe: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c5 4 5 14 0 18-5-4-5-14 0-18Z",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v6m0-10v.5",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  note: "M5 3h14a2 2 0 0 1 2 2v10l-6 6H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM15 21v-6h6M7 8h10M7 12h5",
  file: "M3 6a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v2H6L3 20Zm0 14h16l3-10h-3",
  code: "m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16",
  image: "M3 5h18v14H3zM3 16l6-6 6 6m-2-2 3-3 5 5M15 8h.2",
  customize: "M3 7h3m5 0h10M3 17h10m5 0h3M6 7a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0ZM13 17a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0Z",
  reopen: "M3 11h6M3 11V5m0 6 4-4a8 8 0 1 1-1 10",
  check: "M4 12l5 5L20 6",
  next: "m9 5 7 7-7 7",
  newtab: "M4 4h16v16H4ZM8 12h8m-4-4v8",
};
export type Glyph = keyof typeof paths;

export function Icon(p: { name: Glyph; size?: number; color?: string; filled?: boolean }) {
  const ink = () => p.color ?? token("foreground");
  return <Svg alt="" fadeDuration={0} style={{ width: p.size ?? 19, height: p.size ?? 19 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="' + (p.filled ? ink() : "none") +
      '" stroke-linejoin="round" stroke-linecap="round" stroke-width="' + (p.name === "more" ? 3.3 : 1.65) +
      '" stroke="' + ink() + '" d="' + paths[p.name] + '"/></svg>'} />;
}
export function Logo(p: { size: number }) {
  return <Svg src={icon} alt="" fadeDuration={0} style={{ width: p.size, height: p.size }} />;
}
export function Tool(p: { id: string; icon: Glyph; label: string; press: () => void; disabled?: boolean;
  active?: boolean; filled?: boolean; small?: boolean; text?: boolean }) {
  return <Press testID={p.id} accessibilityLabel={p.label} class={ring} tooltip={<Tooltip label={p.label} placement="bottom" />}
    selected={p.active} disabled={p.disabled} onPress={p.press}
    style={{ ...row, justifyContent: "center", width: p.text ? undefined : p.small ? 27 : 33, height: p.small ? 27 : 33,
      gap: 7, paddingHorizontal: p.text ? 10 : 0, borderRadius: 3, opacity: p.disabled ? 0.35 : 1,
      backgroundColor: p.active ? token("accent") : "transparent" }}
    hoverStyle={{ backgroundColor: token("secondary") }} activeStyle={{ backgroundColor: token("border") }}>
    <Icon name={p.icon} color={token(p.active || p.filled ? "primary" : "foreground")} filled={p.filled} size={p.small ? 16 : 19} />
    <If when={p.text}><Text style={{ fontSize: 13, color: token("foreground") }}>{p.label}</Text></If>
  </Press>;
}

// Bundled marks keep a new tab offline, including on a cold start.
const marks: Record<string, string> = {
  "www.microsoft.com": '<path fill="#f25022" d="M1 1h10.4v10.4H1z"/><path fill="#7fba00" d="M12.6 1H23v10.4H12.6z"/><path fill="#00a4ef" d="M1 12.6h10.4V23H1z"/><path fill="#ffb900" d="M12.6 12.6H23V23H12.6z"/>',
  "www.bing.com": '<path fill="#008bdd" d="M5 1l5 2v14l-5 3Z"/><path fill="#00bbca" d="m5 20 11-6 5 1-11 8Z"/><path fill="#14d1b2" d="m11 7 7 3c3 1 4 4 2 6l-6-2Z"/>',
  "docs.python.org": '<path fill="#3474a4" d="M6.5 6V4C6 .3 17.8-.5 17.8 4v5c0 1.5-1.5 2.5-3 2.5H9C5.5 11.5 5 14 5 17.5H3C-.5 17.5-.5 7 3 7h9V6Z"/><path fill="#ffc42f" d="M17.5 18v2C18 23.7 6.2 24.5 6.2 20v-5c0-1.5 1.5-2.5 3-2.5H15c3.5 0 4-2.5 4-6h2c3.5 0 3.5 10.5 0 10.5h-9v1Z"/><g fill="white"><circle cx="9.5" cy="4" r="1"/><circle cx="14.5" cy="20" r="1"/></g>',
  "github.com": '<circle cx="12" cy="12" r="12" fill="#171921"/><path fill="#fff" d="M6 9Q5 6 6 5L10 7Q12 6.5 14 7L18 5Q19 6 18 9Q20 11 19 14Q18 16 14 17Q15 18 15 23H9V20Q6 21 5 18L3 17Q5 16 6 18Q7 19 9 18L10 17Q6 16 5 14Q4 11 6 9Z"/>',
  "developer.mozilla.org": '<path fill="#111820" d="M1 16 5 4h2v9l4-9h2v9l4-9h2v12h-2V9l-3 7h-3V9l-3 7H5V9l-2 7Z"/><path fill="#0087f8" d="M1 18h22v2H1z"/>',
  "www.wikipedia.org": '<path fill="#16181d" d="M0 4h7v1H5l5.4 12 1.5-3.5L8 5H7V4h10v1h-1.5L13 11l2.7 6L21 5h-2V4h5v1h-1.5L16 20h-1.2l-2.5-5-2.2 5H9L2 5H0zm10.5 1 2 4.5L14.3 5Z"/>',
};
export function SiteIcon(p: { url: string; size?: number }) {
  const host = () => { try { return new URL(p.url).hostname; } catch { return ""; } };
  const size = () => p.size ?? 16;
  return <If when={marks[host()]} else={<Icon name="globe" size={size()} color="#3685cc" />}>
    <View style={{ width: size(), height: size(), borderRadius: 3, backgroundColor: "#ffffff", justifyContent: "center", alignItems: "center" }}>
      <Svg alt="" fadeDuration={0} style={{ width: size(), height: size() }}
        xml={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + marks[host()] + '</svg>'} />
    </View>
  </If>;
}
