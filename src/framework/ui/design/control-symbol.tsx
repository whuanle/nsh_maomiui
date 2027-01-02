import { Image } from "nsh";

/** Small host-scale vectors for passive control decorations. */
export function controlSymbol(path: string, size: number, ink: string, stroke: number | "fill" = 1.8) {
  const paint = stroke === "fill" ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="' + stroke + '"';
  const xml = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16">' +
    '<path ' + paint + ' stroke-linecap="round" stroke-linejoin="round" d="' + path + '"/></svg>';
  return <Image accessibilityElementsHidden src={"data:image/svg+xml," + encodeURIComponent(xml)}
    fadeDuration={0} style={{ width: size, height: size, tintColor: ink, pointerEvents: "none" }} />;
}
