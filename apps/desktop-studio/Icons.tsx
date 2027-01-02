import { token } from "nsh";
import { Svg } from "maomi-ui";

const paths = {
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  code: "m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16",
  close: "M5 5l14 14M5 19 19 5",
  search: "M17.5 10.4a7.1 7.1 0 1 1-14.2 0 7.1 7.1 0 0 1 14.2 0Zm-2.1 5.1 5.3 5.3",
  sun: "M16.4 12a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 1 1 8.8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5",
  moon: "M21 13A9.6 9.6 0 0 1 11 3a9.5 9.5 0 1 0 10 10Z",
  bookmark: "M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5-7 5Z",
  pause: "M7 5h3v14H7zM14 5h3v14h-3z",
  play: "M6 4l13 8-13 8z",
  replay: "M3 4v6h6M3.8 10a8.4 8.4 0 1 1 .8 6",
  copy: "M8 10a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2ZM15 5V3H4a1 1 0 0 0-1 1v11h2",
  file: "M14 2H5v20h14V7l-5-5v5h5M9 13h6m-6 4h4",
  check: "M4 12l5 5L20 6",
};
export type IconName = keyof typeof paths;

export function Icon(props: { name: IconName; color?: string; size?: number; fill?: boolean }) {
  const color = () => props.color ?? token("muted-foreground");
  return <Svg alt="" fadeDuration={0} style={{ width: props.size ?? 18, height: props.size ?? 18 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="' +
      (props.fill ? color() : "none") + '" stroke="' + color() +
      '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="' + paths[props.name] + '"/></svg>'} />;
}
