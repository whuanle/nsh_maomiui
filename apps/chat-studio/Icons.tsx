import { token } from "nsh";
import { Svg, Tooltip, View } from "maomi-ui";
import logo from "./icon.svg?url";

const paths = {
  bolt: "M13.4 2L3 14H11L10.5 22L21 9.5H13L13.4 2Z",
  next: "M9 5L16 12L9 19",
  back: "M15 5L8 12L15 19",
  lens: "M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12Z",
  lensOff: "M3 3L21 21M6 7A8 8 0 0 0 17 18M10 4A8 8 0 0 1 20 14",
  microphone: "M8.5 6A3.5 3.5 0 0 1 15.5 6V12A3.5 3.5 0 0 1 8.5 12ZM5 11.5A7 7 0 0 0 19 11.5M12 18.5V22",
  settings: "M3 7H6M11 7H21M3 17H13M18 17H21M6 7A2.5 2.5 0 1 0 11 7A2.5 2.5 0 1 0 6 7M13 17A2.5 2.5 0 1 0 18 17A2.5 2.5 0 1 0 13 17",
  picture: "M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM3 17L8 12L12 16L16 11L21 16M12 16L15 19M7 8A1.4 1.4 0 1 0 9.8 8A1.4 1.4 0 1 0 7 8",
  plus: "M12 4V20M4 12H20",
  sidebar: "M4 4H20Q21 4 21 6V18Q21 20 19 20H5Q3 20 3 18V6Q3 4 4 4ZM9 4V20",
  new: "M12 4H6Q4 4 4 6V18Q4 20 6 20H18Q20 20 20 18V12M10 14L11 10L19 2L22 5L14 13Z",
  search: "M17 10A7 7 0 1 1 3 10A7 7 0 0 1 17 10M15 15L21 21",
  sun: "M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.5 6.5M17.5 17.5L19 19M19 5L17.5 6.5M5 19L6.5 17.5",
  moon: "M21 14A9 9 0 1 1 10 3Q7 10 14 14Q18 16 21 14Z",
  float: "M10 4H5Q3 4 3 6V18Q3 20 5 20H17Q19 20 19 18V14M12 3H22V11H12Z",
  chart: "M3 4V20H21M7 15L11 10L15 13L21 6M17 6H21V10",
  down: "M6 9L12 15L18 9",
  arrow: "M6 18L18 6M7 6H18V17",
  pulse: "M2 12H7L10 4L14 20L17 12H22",
  code: "M7 6L2 12L7 18M17 6L22 12L17 18M14 4L10 20",
  chat: "M5 4H19Q21 4 21 6V15Q21 17 19 17H10L5 21V17Q3 17 3 15V6Q3 4 5 4Z",
  agent: "M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22",
  undo: "M4 12H15Q21 12 21 18V20M10 6L4 12L10 18",
  close: "M6 6L18 18M18 6L6 18",
  check: "M4 12L10 18L20 6",
  send: "M12 20V4M5 11L12 4L19 11",
  stop: "M6 6H18V18H6Z",
  plug: "M7 8V3M17 3V8M5 8H19V11A7 7 0 0 1 5 11ZM12 18V22",
  file: "M6 3H14L19 8V21H5V3ZM14 3V8H19M9 13H15M9 17H13",
  clock: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L16 14",
};
export type Glyph = keyof typeof paths;
export function Logo(p: { size: number }) {
  return <Svg src={logo} alt="Maomi" style={{ width: p.size, height: p.size }} />;
}
export function Icon(p: { name: Glyph; color?: string; size?: number }) {
  const ink = () => p.color ?? token("foreground");
  return <Svg alt="" style={{ width: p.size ?? 18, height: p.size ?? 18 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="' + paths[p.name] +
      '" fill="' + (p.name === "stop" ? ink() : "none") + '" stroke="' + ink() +
      '" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55"/></svg>'} />;
}

export function ToolButton(p: { id: string; icon: Glyph; label: string; press: () => void; active?: boolean }) {
  return (
    <View role="button" focusable testID={p.id} accessibilityLabel={p.label}
      onPress={p.press} tooltip={<Tooltip label={p.label} placement="bottom" />}
      hoverStyle={{ backgroundColor: token("accent") }}
      class="items-center justify-center rounded-lg"
      style={{ width: 34, height: 34, cursor: "pointer", backgroundColor: p.active ? token("accent") : "transparent" }}>
      <Icon name={p.icon} color={token(p.active ? "primary" : "muted-foreground")} />
    </View>
  );
}
