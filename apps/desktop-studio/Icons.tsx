import { token } from "nsh";
import { Svg } from "maomi-ui";

const paths = {
  files: "M5 7h14l-4-4m4 14H5l4 4M5 11h5m4 2h5",
  notes: "M14 3H5v18h14V8l-5-5v5h5M9 12h6m-6 4h4",
  loop: "M2 12h5l3-8 4 16 3-8h5",
  motion: "M7 3v4m-2-2h4M18 16v6m-3-3h6M14 3l1.8 5.2L21 10l-5.2 1.8L14 17l-1.8-5.2L7 10l5.2-1.8Z",
  settings: "M4 6h5m4 0h7M4 12h9m4 0h3M4 18h3m4 0h9M9 4v4m8 2v4M7 16v4",
  file: "M14 2H5v20h14V7l-5-5v5h5M9 13h6m-6 4h4",
  check: "M4 12l5 5L20 6",
};
export type IconName = keyof typeof paths;

export function Icon(props: { name: IconName; color?: string; size?: number }) {
  return <Svg alt="" fadeDuration={0} style={{ width: props.size ?? 19, height: props.size ?? 19 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="' +
      (props.color ?? token("muted-foreground")) + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="' +
      paths[props.name] + '"/></svg>'} />;
}
