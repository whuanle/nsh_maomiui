import { colorScheme, token, type ViewStyle } from "nsh";

export type ControlSize = "small" | "medium" | "large";
export type FieldVariant = "outlined" | "filled" | "borderless" | "underlined";

// Light and dark swatches also serve as text on the card surface.
const componentColors = {
  red: ["#d32029", "#ff8885"],
  volcano: ["#bd3c14", "#ff9c75"],
  orange: ["#ad4e00", "#ffb65c"],
  gold: ["#906100", "#ffda66"],
  yellow: ["#786800", "#fff566"],
  lime: ["#527600", "#c4ec66"],
  green: ["#197637", "#85df77"],
  cyan: ["#00787c", "#5cdbd3"],
  blue: ["#1466cf", "#85b9ff"],
  geekblue: ["#354acb", "#a2b3ff"],
  purple: ["#722ed1", "#c6a1ff"],
  magenta: ["#b21870", "#ff95cd"],
  pink: ["#cb2166", "#ff9ebd"],
} as const;

export type ComponentColor = "default" | "primary" | "danger" | keyof typeof componentColors;

function swatch(color: ComponentColor, highContrast: boolean) {
  if (color === "default") return { ink: token("foreground"), onSolid: token("card") };
  if (color === "danger") return { ink: token("destructive"), onSolid: token("destructive-foreground") };
  if (color === "primary" || highContrast) return { ink: token("primary"), onSolid: token("primary-foreground") };
  const dark = colorScheme() === "dark";
  return { ink: componentColors[color][dark ? 1 : 0], onSolid: dark ? "#111111" : "#ffffff" };
}

/** Call in a reactive style or computed value to follow live theme changes. */
export function componentPalette(color: ComponentColor, highContrast: boolean) {
  const { ink, onSolid } = swatch(color, highContrast);
  return {
    ink, onSolid,
    fill: `color-mix(in srgb, ${ink} 9%, ${token("card")})`,
    softInk: `color-mix(in srgb, ${ink} 80%, ${token("foreground")})`,
  };
}

export function fieldVariantStyle(variant: FieldVariant | undefined, color: ComponentColor | undefined,
  highContrast: boolean): ViewStyle {
  if (!variant && !color) return {};
  const palette = color ? componentPalette(color, highContrast) : undefined;
  const borderColor = palette?.ink ?? token("input");
  switch (variant) {
    case "filled":
      return { borderColor: highContrast ? borderColor : "transparent", borderWidth: 1,
        backgroundColor: palette?.fill ?? token("secondary") };
    case "borderless":
      return { borderWidth: 0, backgroundColor: "transparent" };
    case "underlined":
      return { borderColor, borderWidth: 0, borderBottomWidth: 1, borderRadius: 0, backgroundColor: "transparent" };
    default:
      return { borderColor, borderWidth: 1, backgroundColor: token("card") };
  }
}
