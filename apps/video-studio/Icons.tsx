import { token } from "nsh";
import { Button } from "nsh/base";
import { Svg, Tooltip } from "maomi-ui";

const paths = {
  play: "M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z",
  pause: "M5 4h5v16H5zM14 4h5v16h-5z",
  stop: "M6 5h12q1 0 1 1v12q0 1-1 1H6q-1 0-1-1V6q0-1 1-1",
  forward: "M3 5l10 7L3 19zM13 5l10 7-10 7z",
  replay: "M3 10a9 9 0 1 1 1.3 7.2M3 4v6h6",
  volume: "M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
  mute: "M2 9h4l6-5v16l-6-5H2zM16 9l6 6m0-6-6 6",
  subtitles: "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM6 11h3m4 0h5M6 15h7m3 0h2",
  theater: "M2 6h20v12H2z",
  normal: "M2 5h20v14H2zM16 5v14",
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5",
  shrink: "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5",
  loop: "M3 11V9a3 3 0 0 1 3-3h14l-3-3m3 3-3 3m4 4v2a3 3 0 0 1-3 3H4l3-3m-3 3 3 3",
  folder: "M3 18V5q0-1 1-1h5l2 3h8q1 0 1 1v2M3 19l3-9h16l-3 9z",
  link: "M10 14l4-4M8 10l-3 3a4.25 4.25 0 0 0 6 6l3-3M10 8l3-3a4.25 4.25 0 0 1 6 6l-3 3",
  panel: "M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1ZM14 5v14",
  message: "M4 4h16q1 0 1 1v12q0 1-1 1h-5l-3 3-3-3H4q-1 0-1-1V5q0-1 1-1ZM7 9h10M7 13h6",
  settings: "M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  copy: "M9 8h11v13H9zM15 5V3H4v13h2",
  close: "M6 6l12 12M18 6 6 18",
  note: "M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5zM9 9h6m-3-3v6",
  check: "M4 12l5 5L20 6",
  sound: "M4 10v4m4-9v14m4-11v8m4-13v18m4-11v4",
};
type Glyph = keyof typeof paths;
export const row = { flexDirection: "row", alignItems: "center" } as const;
export const muted = () => token("muted-foreground");

export function Icon(props: { name: Glyph; color?: string; size?: number }) {
  const fill = () => ["play", "pause", "forward", "stop"].includes(props.name);
  return <Svg alt="" fadeDuration={0} style={{ width: props.size ?? 18, height: props.size ?? 18 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="' + paths[props.name] +
      '" fill="' + (fill() ? props.color ?? "#fff" : "none") + '" stroke="' + (fill() ? "none" : props.color ?? "#fff") +
      '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'} />;
}

export function Tool(p: { id: string; icon: Glyph; label: string; action?(): void; active?: boolean; disabled?: boolean;
  size?: number; subdued?: boolean }) {
  return <Button testID={p.id} accessibilityLabel={p.label} onPress={p.action} disabled={p.disabled}
    tooltip={p.action ? <Tooltip label={p.label} /> : undefined} class="focus-visible:outline-2! focus-visible:outline-ring!"
    hoverStyle={{ backgroundColor: "#ffffff20" }} activeStyle={{ backgroundColor: "#ffffff31" }}
    style={{ width: 34, height: 34, alignItems: "center", justifyContent: "center", borderRadius: 7, opacity: p.disabled ? 0.42 : 1 }}>
    <Icon name={p.icon} size={p.size ?? 20} color={p.active ? token("primary") : p.subdued ? muted() : "#ffffff"} />
  </Button>;
}
