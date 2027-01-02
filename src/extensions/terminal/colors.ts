// ANSI 0–7 followed by 8–15. The host also uses these for SGR 38/48;5;0–15.
// Leave indices 16–255 and explicit RGB values to the terminal emulator.
const colors = {
  vivid: {
    dark: [
      "#788397", "#ff6175", "#44d489", "#f3b943", "#619dff", "#ca82ff", "#25c9d9", "#c1cbda",
      "#9ba7bd", "#ff96a3", "#8cf8ac", "#ffe57a", "#9dc7ff", "#eca9ff", "#81f5f3", "#ffffff",
    ],
    light: [
      "#141d2b", "#b81c35", "#00643b", "#854600", "#153fb5", "#7721a8", "#035a72", "#535e70",
      "#394253", "#d22647", "#00814b", "#a45b00", "#1961db", "#a12ebd", "#007789", "#6c7788",
    ],
  },
  soft: {
    dark: [
      "#768296", "#e4878d", "#85cba1", "#e1b575", "#8cace0", "#c59cdc", "#74bfc3", "#c7cfda",
      "#9faabd", "#fbb5ad", "#b2e4c0", "#f5d599", "#b0cbf4", "#e2bff1", "#9fe6e3", "#f7fafc",
    ],
    light: [
      "#232936", "#993742", "#205d42", "#764720", "#344e8a", "#6f447f", "#265668", "#505865",
      "#384055", "#b84f5b", "#347c55", "#8d6134", "#506da6", "#8e578d", "#387484", "#6d7582",
    ],
  },
};

export type TerminalColorPreset = keyof typeof colors | "classic";

/** Pass to Terminal.palette.ansi. Classic uses the native 16 colors, including literal black and white. */
export function terminalAnsiColors(scheme: "light" | "dark", preset: TerminalColorPreset = "vivid"): string[] | null {
  return preset === "classic" ? null : colors[preset][scheme].slice();
}
