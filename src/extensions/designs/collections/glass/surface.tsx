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
    return { style, ink, selectedInk, dark, settings, custom, track: !solid && motion && props.interactive };
  });
}

export const GlassSurface = /* @__PURE__ */ defineStyledComponent<GlassSurfaceProps>("designs.GlassSurface", [], props => {
  const [options, native] = split(props, ["tone", "material", "settings", "blur", "fillOpacity", "interactive",
    "style", "children", "renderBackdrop", "onLayout", "onMouseMove", "onMouseLeave"] as const);
  const glass = useGlass(options);
  const pointer = signal("");
  let size = { width: 0, height: 0 };
  // NSH gradient centers take percentages. Mouse coordinates are local points.
  const percent = (position: number, length: number) => Math.round(Math.max(0, Math.min(1, position / length)) * 1000) / 10 + "%";
  const highlight = () => glass().track && pointer()
    ? { backgroundImage: "radial-gradient(circle at " + pointer() + ", #ffffff30, #ffffff00 68%), " + glass().style.backgroundImage }
    : undefined;
  return <View {...native} style={[glass().style, highlight(), options.style]}
    onLayout={options.interactive || options.onLayout ? e => {
      size = e.bounds.size;
      options.onLayout?.(e);
    } : undefined}
    onMouseMove={options.interactive || options.onMouseMove ? e => {
      if (glass().track && size.width && size.height) {
        pointer.set(percent(e.position.x, size.width) + " " + percent(e.position.y, size.height));
      }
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

export interface GlassFrameProps extends Pick<GlassSurfaceProps,
  "tone" | "testID" | "children" | "settings" | "style" | "class" | "classList"> {
  /** Keep the contents mounted when the surrounding kit is switched off. */
  active?: boolean;
  toolbar?: JSX.Element;
}

/**
 * A single material strip above an opaque content well. A tall scrolling table
 * or native media surface should never cost a backdrop read per row or frame.
 */
export const GlassFrame = /* @__PURE__ */ defineStyledComponent<GlassFrameProps>("designs.GlassFrame", [], props => {
  const theme = useTheme();
  const glass = useGlass(props);
  const on = () => props.active ?? true;
  const radius = () => Math.min(24, glass().settings.radius);
  const inset = () => on() ? (theme.density === "compact" ? 5 : 8) : 0;
  return <View testID={props.testID} class={props.class} classList={props.classList}
    style={[on() ? {
      borderColor: theme.tokens.border, borderWidth: 1, borderRadius: radius(), padding: inset(), gap: inset(),
      backgroundColor: theme.tokens.base,
      backgroundImage: theme.appearance === "highContrast" ? "none" :
        "linear-gradient(135deg, " + glass().settings.tint + alpha(Math.min(.45, glass().settings.fillOpacity)) +
        ", " + glass().settings.tint + "0c)",
    } : {}, props.style]}>
    <If when={on() && "toolbar" in props}>
      <GlassSurface testID={props.testID && props.testID + "-toolbar"} settings={{ ...props.settings,
        material: theme.appearance === "highContrast" ? "solid" : "frosted",
        radius: Math.max(0, radius() - inset()), shadow: .05 }}
        style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
        {props.toolbar}
      </GlassSurface>
    </If>
    <View testID={props.testID && props.testID + "-content"} style={on() ? {
      backgroundColor: theme.tokens.base, borderRadius: Math.max(0, radius() - inset()),
    } : {}}>{props.children}</View>
  </View>;
});
