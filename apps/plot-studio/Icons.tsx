import { token } from "nsh";
import { Button } from "nsh/base";
import { Svg, Tooltip } from "maomi-ui";

const paths = {
  energy: "M13 2 4 14h7l-1 8 10-13h-8z",
  factory: "M3 20V9l6 3V9l6 3V4h5l1 16H3ZM7 16h1m3 0h1m3 0h1",
  monitor: "M2 13h5l3-9 4 16 3-10 2 3h3",
  wall: "M3 4h18v13H3zM12 17v4m-5 0h10M7 13v-3m5 3V7m5 6V9",
  design: "M4 3v18m8-18v18m8-18v18M1 9h6m2 6h6m2-9h6",
  moon: "M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  contrast: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18v18m3-17v16m3-14v12",
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  collapse: "M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5",
  shift: "M3 7h17l-4-4m5 14H4l4 4",
};

type Glyph = keyof typeof paths;
export function Icon(props: { name: Glyph; color?: string }) {
  return <Svg alt="" fadeDuration={0} style={{ width: 17, height: 17 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="' + paths[props.name] +
      '" fill="none" stroke="' + (props.color ?? token("foreground")) +
      '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'} />;
}

export function Tool(props: { id: string; label: string; icon: Glyph; action(): void }) {
  return <Button testID={props.id} accessibilityLabel={props.label} onPress={props.action}
    tooltip={<Tooltip label={props.label} />} class="focus-visible:outline-2! focus-visible:outline-ring!"
    style={{ padding: 8, borderRadius: 6 }} hoverStyle={{ backgroundColor: token("accent") }}>
    <Icon name={props.icon} />
  </Button>;
}
