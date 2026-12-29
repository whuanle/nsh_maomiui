import { Canvas, Path2D } from "nsh";

// A common 20-point grid keeps the toolbar independent of installed icon fonts.
const paths = {
  code: "M6 5L1.5 10L6 15 M14 5L18.5 10L14 15 M12 3L8 17",
  wrap: "M2 4H18 M2 9H14.5A3.5 3.5 0 0 1 14.5 16H10 M12.5 13.5L10 16L12.5 18.5 M2 15H5.5",
  detach: "M9 4H4Q2.5 4 2.5 5.5V16Q2.5 17.5 4 17.5H14.5Q16 17.5 16 16V11 M12 2.5H17.5V8 M17 3L9 11",
  dock: "M4 3H16Q18 3 18 5V15Q18 17 16 17H4Q2 17 2 15V5Q2 3 4 3Z M12 3V17 M5 10H9 M7 8L9 10L7 12",
  settings: "M2.5 6H5 M10 6H17.5 M2.5 14H10 M15 14H17.5 M10 6A2.5 2.5 0 1 1 5 6A2.5 2.5 0 1 1 10 6Z M15 14A2.5 2.5 0 1 1 10 14A2.5 2.5 0 1 1 15 14Z",
  close: "M4.5 4.5L15.5 15.5 M4.5 15.5L15.5 4.5",
  pick: "M6 2.5H2.5V6 M10 2.5H16.5V6 M2.5 10V16.5H6 M7 7L17.5 11L13 12.8L11 17.5Z M13 13L17.5 17.5",
  locate: "M16 10A6 6 0 1 1 4 10A6 6 0 1 1 16 10Z M10 1.5V6 M10 14V18.5 M1.5 10H6 M14 10H18.5 M10 9.5V10.5",
  compact: "M2 3.5H18L12 10V15.5L8 17V10Z",
  expand: "M5 7L10 2L15 7 M5 13L10 18L15 13",
  collapse: "M5 2.5L10 7.5L15 2.5 M5 17.5L10 12.5L15 17.5",
  copy: "M7 7H17V17H7Z M3 13V3H13",
  done: "M3 10L8 15L17 5",
  down: "M4.5 7.5L10 13L15.5 7.5",
  up: "M4.5 12.5L10 7L15.5 12.5",
  search: "M14 8.5A5.5 5.5 0 1 1 3 8.5A5.5 5.5 0 1 1 14 8.5Z M12.5 12.5L17.5 17.5",
};
export type Glyph = keyof typeof paths;
const vectors = new Map<Glyph, Path2D>();

export function InspectorIcon(props: { name: Glyph; color: string; size?: number }) {
  return <Canvas accessibilityElementsHidden
    style={{ width: props.size ?? 18, height: props.size ?? 18, pointerEvents: "none" }}
    draw={(cx, size) => {
      const glyph = props.name;
      const path = vectors.get(glyph) ?? new Path2D(paths[glyph]);
      vectors.set(glyph, path);
      cx.scale(size.width / 20, size.height / 20);
      cx.strokeStyle = props.color;
      cx.lineWidth = 1.65;
      cx.lineCap = "round";
      cx.lineJoin = "round";
      cx.stroke(path);
    }} />;
}
