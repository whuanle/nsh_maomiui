import { Text, token, View, type JSX } from "nsh";
import { Svg, useTheme } from "maomi-ui";
import { GlassSegmented, GlassSurface, type GlassSettings, type GlassTone } from "maomi-ui-designs/glass";
import { canMountShader } from "maomi-ui-shader";
import { GlassLens } from "../../cases/glass-lens";
import { durations, type Focus } from "./Focus";

const paths = {
  home: "M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 1h4M12 4V1M18.5 6.5l2-2M12 8v5l3 2",
  tasks: "M9 4h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9M3 4l2 2 4-4M7 12l2 2 4-5m2 3h2M7 17h10",
  calendar: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4M8 14h.2m3.8 0h.2m3.8 0h.2M8 17.5h.2m3.8 0h.2",
  history: "M3 19h18M5.5 15V9M12 15V4m6.5 11v-4",
  controls: "M4 7h4m4 0h8M4 17h8m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm4 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  sidebar: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM9 4v16",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  collapse: "M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5",
  add: "M12 5v14M5 12h14",
  play: "M6 5q0-2 2-1l12 7q1.5 1 0 2L8 20q-2 1-2-1Z",
  pause: "M8 5v14m8-14v14",
  edit: "M5 15 16 4q1-1 2 0l2 2q1 1 0 2L9 19l-5 1ZM14 6l4 4M13 20h7",
  check: "M4 12l5 5L20 6",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
};
export type SymbolName = keyof typeof paths;

export function icon(name: SymbolName, size = 18) {
  return (color: string) => <Svg alt="" fadeDuration={0} style={{ width: size, height: size }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="none" stroke="' + color +
      '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="' + paths[name] + '"/></svg>'} />;
}

export const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const;
export const white = "#ffffff";
export const line = "#ffffff30";
export const muted = () => ({ color: "#edeefa", fontSize: 13, lineHeight: 20 });
export const heading = { fontSize: 17, color: white, fontWeight: "600" } as const;
export const grow = { flex: 1, minWidth: 0 } as const;
export const lens = canMountShader() ? (value: GlassSettings) => <GlassLens value={value} quality="adaptive" /> : undefined;
export function panelSettings(f: Focus, sidebar = false) {
  const tint = { smoke: "#171132", mist: "#0d2838", prism: "#241344", amber: "#381824", liquid: "#121c39" };
  return { tint: tint[f.preset()], blur: sidebar ? 22 : 19, radius: 26, shadow: .16, highlight: .45,
    fillOpacity: (sidebar ? .4 : .53) + .25 * f.opacity() / 100 };
}
export function WorkspaceSurface(props: { focus: Focus; narrow: boolean; children?: JSX.Element; testID?: string }) {
  const theme = useTheme();
  const f = props.focus;
  // Keep a dark underlay beneath dense text, including when the selected tint is nearly clear.
  return <GlassSurface tone="dark" testID={props.testID} material="frosted"
    settings={panelSettings(f)} renderBackdrop={lens}
    style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
    <View style={{ flex: 1, minHeight: 0, gap: 20, padding: props.narrow ? 16 : 28,
      backgroundColor: theme.appearance === "highContrast" ? token("background") : "transparent" }}>
      {props.children}
    </View>
  </GlassSurface>;
}


export function Length(props: { minutes: number; change: (n: number) => void; disabled?: boolean; tone?: GlassTone; prefix?: string }) {
  const items = durations.map(n => ({ key: String(n), label: n + " 分钟", testID: (props.prefix ?? "duration-") + n }));
  return <GlassSegmented tone={props.tone} items={items} value={String(props.minutes)} disabled={props.disabled}
    accessibilityLabel="专注时长" onValueChange={n => props.change(Number(n))} />;
}

export function Empty(props: { name: SymbolName; title: string; help: string; children?: JSX.Element }) {
  return <View style={{ alignItems: "center", gap: 10, paddingVertical: 32, paddingHorizontal: 10 }}>
    <View style={{ width: 64, height: 64, alignItems: "center", justifyContent: "center",
      borderRadius: 22, borderWidth: 1, borderColor: line, backgroundColor: "#ffffff10", marginBottom: 6 }}>
      {icon(props.name, 30)(white)}
    </View>
    <Text style={heading}>{props.title}</Text>
    <Text style={{ ...muted(), textAlign: "center", marginBottom: 5 }}>{props.help}</Text>
    {props.children}
  </View>;
}
