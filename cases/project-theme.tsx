import { computed, type JSX } from "nsh";
import { createThemeEnvironment, MotionView, ThemeProvider, type ComponentStyles, type DesignKit, type ThemeAppearance } from "maomi-ui";
import { GlassProvider, GlassSurface, type GlassSettings } from "maomi-ui-designs/glass";
import { radius, type Project, type Target } from "./theme-project";

export type Lens = (value: GlassSettings) => JSX.Element;
export function palette(project: Project, mode: ThemeAppearance) {
  const vars = project.theme.cssVars;
  const colors = mode === "highContrast" ? {
    foreground: "#ffffff", background: "#000000", primary: "#ffff00", "primary-foreground": "#000000",
    border: "#ffffff", destructive: "#ff8899", card: "#000000", "muted-foreground": "#eeeeee", ring: "#00ffff",
  } : vars[mode];
  return (key: string) => {
    const lookup = (name: string) => String((colors as Record<string, unknown>)[name] ?? vars.theme[name] ?? "#000000");
    let result = lookup(key);
    const visited = new Set<string>();
    while (result.startsWith("var(")) {
      if (visited.has(result)) return "#000000";
      visited.add(result);
      result = lookup(result.slice(6, -1));
    }
    return result;
  };
}

export function projectStyles(project: Project, mode: ThemeAppearance): ComponentStyles {
  const d = project.design;
  const color = palette(project, mode);
  const override = (key: Target) => mode === "highContrast" ? {} : d.overrides[key];
  const frame = (key: Target, invalid = false) => {
    const item = override(key);
    const bg = item.background ?? color(key === "Button" ? "primary" : "card");
    return "rounded-[" + radius(project, key) + "px] border-[" + d.border + "px] border-[" +
      color(invalid ? "destructive" : "border") + "] bg-[" + bg + "]" +
      (item.hover ? " hover:bg-[" + item.hover + "]" : "") + (item.disabled ? " disabled:bg-[" + item.disabled + "]" : "");
  };
  const label = (key: Target) => "text-[" + (override(key).text ?? color(key === "Button" ? "primary-foreground" : "foreground"))
    + "] text-[" + d.fontSize + "px] leading-[" + d.lineHeight + "px] " +
    ({ "400": "font-normal", "500": "font-medium", "600": "font-semibold", "700": "font-bold" })[d.weight];
  return {
    Button: p => p.appearance === "danger" || p.color === "danger" ? { class: "rounded-[" + radius(project, "Button") + "px]" }
      : { class: frame("Button") + " disabled:opacity-50", labelClass: label("Button") },
    TextField: p => ({ class: frame("TextField", p.invalid) + " " + label("TextField"), labelClass: label("TextField") }),
    Dialog: {
      class: d.glassDialog && mode !== "highContrast" ? "rounded-[" + radius(project, "Dialog") + "px] p-0 border-0 bg-transparent" : frame("Dialog"),
      titleClass: label("Dialog"), descriptionClass: label("Dialog"),
    },
  };
}

/** Mount at the root to set NSH's palette or inside a provider for a scoped component preview. */
export function ProjectTheme(props: {
  project: Project; mode: ThemeAppearance; reduced?: boolean; renderLens?: Lens; children?: JSX.Element;
}) {
  const design = () => props.project.design;
  const env = createThemeEnvironment(() => ({
    appearance: props.mode, density: design().density, motion: props.reduced ? "reduced" : "normal", palette: props.project.theme,
  }));
  const styles = computed(() => projectStyles(props.project, props.mode));
  const glass = () => design().glassDialog && props.mode !== "highContrast";
  const templates: DesignKit["templates"] = {
    Dialog: (source, content) => <MotionView appear visible={source.open ?? true}>
      <GlassSurface testID={source.testID ? source.testID + "-glass" : undefined}
        settings={{ radius: radius(props.project, "Dialog") }}
        renderBackdrop={design().optics ? props.renderLens : undefined}
        style={{ gap: design().gap, padding: Math.max(20, radius(props.project, "Dialog") * .42) }}>{content()}</GlassSurface>
    </MotionView>,
  };
  const standard: DesignKit["templates"] = {
    Dialog: (source, content) => <MotionView appear visible={source.open ?? true} style={{ gap: design().gap }}>{content()}</MotionView>,
  };
  const kits = computed<DesignKit[]>(() => {
    const d = design();
    return [{ name: "project", transitions: {
      enter: Math.round(d.enter / d.speed), exit: Math.round(d.exit / d.speed), easing: d.easing,
      control: d.transition === "none" ? 0 : Math.round((d.control ?? 280) / d.speed),
      page: d.transition, dialog: d.transition, preset: d.transition,
    }, templates: glass() ? templates : standard }];
  });
  return <GlassProvider value={design().glass}>
    <ThemeProvider value={env} inheritKits={false} components={styles()} kits={kits()}>{props.children}</ThemeProvider>
  </GlassProvider>;
}
