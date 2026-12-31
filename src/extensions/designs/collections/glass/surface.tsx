import { computed, signal, split, token, View, type JSX, type ViewProps, type ViewStyle } from "nsh";
import { defineStyledComponent, useTheme } from "maomi-ui";
import { createGlassMaterial, useGlassMaterial, type GlassSettings, type GlassMaterial } from "./material";

export type { GlassMaterial } from "./material";
export type GlassTone = "auto" | "light" | "dark";

export interface GlassSurfaceProps extends ViewProps {
  tone?: GlassTone;
  material?: GlassMaterial;
  blur?: number;
  fillOpacity?: number;
  settings?: Partial<GlassSettings>;
  interactive?: boolean;
  /** Optional application renderer for an absolute, non-interactive backdrop. */
  renderBackdrop?: (settings: GlassSettings) => JSX.Element;
}

function alpha(value: number) {
  return Math.round(value * 255).toString(16).padStart(2, "0");
}

export function useGlass(props: GlassSurfaceProps) {
  const theme = useTheme();
  const inherited = useGlassMaterial();
  return computed(() => {
    const contrast = theme.appearance === "highContrast";
    const dark = props.tone === "dark" || ((props.tone ?? "auto") === "auto" && theme.appearance === "dark");
    const clear = props.material === "clear";
    // Keep the original four material defaults when no provider was installed.
    const base = inherited() ?? createGlassMaterial("mist", {
      tint: dark ? "#101522" : "#f8fafc", fillOpacity: clear ? .28 : dark ? .58 : .68,
      blur: clear ? 10 : 24, radius: 24, highlight: dark ? .31 : .72, shadow: .14, saturation: 1,
    });
    const settings = createGlassMaterial(base, { ...props.settings,
      material: props.material ?? props.settings?.material, blur: props.blur ?? props.settings?.blur,
      fillOpacity: props.fillOpacity ?? props.settings?.fillOpacity });
    const solid = contrast || settings.material === "solid";
    const custom = !solid && !!props.renderBackdrop;
    const liquid = !custom && !solid && settings.material === "liquid";
    const fill = settings.tint + alpha(solid ? 1 : settings.fillOpacity);
    const ink = contrast ? token("foreground") : dark ? "#ffffff" : "#111827";
    const selectedInk = contrast ? token("background") : dark ? "#111827" : "#ffffff";
    const motion = theme.motion === "normal";
    const style: ViewStyle = {
      borderRadius: settings.radius, borderCurve: "continuous", borderWidth: 1,
      backgroundColor: contrast ? token("background") : custom ? "transparent" : fill,
      borderColor: contrast ? ink : "#ffffff" + alpha(settings.highlight),
      backgroundImage: solid ? "none" : "linear-gradient(135deg, #ffffff" + alpha(.26 * settings.highlight) + ", #ffffff00 55%, #ffffff0c)",
      boxShadow: solid ? "none" : "0 8px 24px #08132b" + alpha(settings.shadow) + ", inset 0 1px 0 #ffffff" + alpha(.45 * settings.highlight),
      backdropFilter: !custom && !solid && settings.blur ? "blur(" + settings.blur + "px) saturate(" + settings.saturation + ")" : "none",
      glassEffect: liquid ? props.interactive && motion ? "regular interactive" : "regular" : "none",
      glassTintColor: liquid ? fill : undefined,
      transitionProperty: "background-color, border-color", transitionDuration: motion && !contrast ? settings.duration : 0,
    };
    return { style, ink, selectedInk, settings, custom, track: !solid && motion && props.interactive };
  });
}

export const GlassSurface = /* @__PURE__ */ defineStyledComponent<GlassSurfaceProps>("designs.GlassSurface", [], props => {
  const [options, native] = split(props, ["tone", "material", "settings", "blur", "fillOpacity", "interactive",
    "style", "children", "renderBackdrop", "onMouseMove", "onMouseLeave"] as const);
  const glass = useGlass(options);
  const pointer = signal("");
  const highlight = () => glass().track && pointer()
    ? { backgroundImage: "radial-gradient(circle at " + pointer() + ", #ffffff30, #ffffff00 68%), " + glass().style.backgroundImage }
    : undefined;
  return <View {...native} style={[glass().style, highlight(), options.style]}
    onMouseMove={options.interactive || options.onMouseMove ? e => {
      if (glass().track) pointer.set(Math.round(e.position.x) + "px " + Math.round(e.position.y) + "px");
      options.onMouseMove?.(e);
    } : undefined}
    onMouseLeave={options.interactive || options.onMouseLeave ? e => {
      pointer.set("");
      options.onMouseLeave?.(e);
    } : undefined}>
    <If when={glass().custom}>{options.renderBackdrop?.(glass().settings)}</If>
    {options.children}
  </View>;
});
