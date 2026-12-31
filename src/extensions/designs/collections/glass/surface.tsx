import { computed, split, token, View, type ViewProps, type ViewStyle } from "nsh";
import { defineStyledComponent, useTheme } from "maomi-ui";

export type GlassTone = "auto" | "light" | "dark";
export type GlassMaterial = "clear" | "frosted" | "liquid" | "solid";

export interface GlassSurfaceProps extends ViewProps {
  tone?: GlassTone;
  /** Liquid requests the host glass material with a blur fallback. */
  material?: GlassMaterial;
  /** Backdrop radius in points, limited to 0..64. Zero disables the blur fallback. */
  blur?: number;
  /** Tint opacity in 0..1. Does not affect the content. */
  fillOpacity?: number;
  /** Request native press highlights on interactive liquid surfaces. */
  interactive?: boolean;
}

function bounded(value: number | undefined, fallback: number, max: number) {
  return value !== undefined && Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : fallback;
}

export function useGlass(props: GlassSurfaceProps) {
  const theme = useTheme();
  return computed(() => {
    const contrast = theme.appearance === "highContrast";
    const dark = props.tone === "dark" || ((props.tone ?? "auto") === "auto" && theme.appearance === "dark");
    const solid = contrast || props.material === "solid";
    const clear = props.material === "clear";
    const liquid = !solid && props.material === "liquid";
    const blur = solid ? 0 : bounded(props.blur, clear ? 10 : 24, 64);
    const alpha = solid ? 1 : bounded(props.fillOpacity, clear ? 0.28 : dark ? 0.58 : 0.68, 1);
    const fill = (dark ? "#101522" : "#f8fafc") + Math.round(alpha * 255).toString(16).padStart(2, "0");
    const ink = contrast ? token("foreground") : dark ? "#ffffff" : "#111827";
    const selectedInk = contrast ? token("background") : dark ? "#111827" : "#ffffff";
    const style: ViewStyle = {
      borderRadius: 24, borderCurve: "continuous", borderWidth: 1,
      backgroundColor: contrast ? token("background") : fill,
      borderColor: contrast ? ink : dark ? "#ffffff50" : "#ffffffb8",
      backgroundImage: solid ? "none" : "linear-gradient(135deg, #ffffff24, #ffffff00 55%, #ffffff0c)",
      boxShadow: solid ? "none" : "0 8px 24px #08132b24, inset 0 1px 0 #ffffff38",
      backdropFilter: blur ? "blur(" + blur + "px)" : "none",
      glassEffect: liquid ? props.interactive && theme.motion === "normal" ? "regular interactive" : "regular" : "none",
      glassTintColor: liquid ? fill : undefined,
    };
    return { style, ink, selectedInk };
  });
}

/** Applies the material only to the backdrop. Content and event handlers stay on the original view. */
export const GlassSurface = /* @__PURE__ */ defineStyledComponent<GlassSurfaceProps>("designs.GlassSurface", [], props => {
  const [options, native] = split(props, ["tone", "material", "blur", "fillOpacity", "interactive", "style", "children"] as const);
  const glass = useGlass(options);
  return <View {...native} style={[glass().style, options.style]}>{options.children}</View>;
});
