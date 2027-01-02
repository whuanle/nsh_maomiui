import { computed, type JSX } from "nsh";
import { createThemeEnvironment, familyStyles, isStyleTarget, MotionView, resolveStyle, styleFamilies,
  stylePart, ThemeProvider, type ComponentStyles, type DesignKit, type StyleFamily, type ThemeAppearance } from "maomi-ui";
import { GlassProvider, GlassSurface, type GlassSettings } from "maomi-ui-designs/glass";
import { radius, resolveVariable, type Project } from "./theme-project";
import { mainPart, type PartStyle, type Target } from "./theme-components";

export type Lens = (value: GlassSettings) => JSX.Element;
export function palette(project: Project, mode: ThemeAppearance) {
  const vars = project.theme.cssVars;
  const colors = mode === "highContrast" ? {
    foreground: "#ffffff", background: "#000000", primary: "#ffff00", "primary-foreground": "#000000",
    border: "#ffffff", input: "#ffffff", destructive: "#ff8899", card: "#000000", "card-foreground": "#ffffff",
    "muted-foreground": "#eeeeee", ring: "#00ffff",
  } : vars[mode];
  return (key: string) => String(resolveVariable(colors, vars.theme, key) ?? "#000000");
}

export function resolveColor(value: string, color: (name: string) => string) {
  return value.startsWith("var(--") ? color(value.slice(6, -1)) : value;
}

const fontWeights = { "400": "font-normal", "500": "font-medium", "600": "font-semibold", "700": "font-bold" };

// Only validated numbers, colors and named choices can reach the style sheet.
// Local tokens resolve against the current scheme on every palette change.
function partClasses(style: PartStyle, color: (name: string) => string) {
  const classes: string[] = [];
  const paint = (name: string, value?: string) => {
    if (value) classes.push(name + "-[" + resolveColor(value, color) + "]");
  };
  paint("bg", style.background);
  paint("text", style.text);
  paint("border", style.borderColor);
  paint("focus:border", style.focus);
  for (const key of ["hover", "active", "selected", "checked", "pressed", "disabled"] as const) paint(key + ":bg", style[key]);
  if (style.radius !== undefined) classes.push("rounded-[" + style.radius + "px]");
  if (style.borderWidth !== undefined) classes.push("border-[" + style.borderWidth + "px]");
  if (style.paddingX !== undefined) classes.push("px-[" + style.paddingX + "px]");
  if (style.shadow) classes.push("shadow-" + style.shadow);
  if (style.weight) classes.push(fontWeights[style.weight]);
  if (style.fontSize !== undefined) classes.push("text-[" + style.fontSize + "px]", "leading-[" + (style.fontSize + 6) + "px]");
  return classes.join(" ");
}

type State = { disabled?: boolean; loading?: boolean; invalid?: boolean; errorMessage?: string; appearance?: string;
  variant?: string; color?: string; destructive?: boolean; confirmColor?: string; confirmDisabled?: boolean };
type Rules = Partial<Record<Target, Record<string, PartStyle>>>;
const primary = (p: State) => (!p.appearance || p.appearance === "primary") && (!p.color || p.color === "primary")
  && (!p.variant || p.variant === "solid");

// Avoid repainting destructive actions, invalid inputs and explicitly colored controls.
// Sizes still inherit. State utilities belong on their actual native slots.
function safeStyle(style: PartStyle, target: Target, slot: string, p: State): PartStyle {
  const family = stylePart(target, slot)?.family;
  const disabled = p.disabled || p.loading || (slot === "confirmButtonClass" && p.confirmDisabled);
  const field = family === "fields";
  const variant = (target === "Button" && !primary(p)) || (field && (p.variant || p.color))
    || (slot === "confirmButtonClass" && (p.destructive || p.confirmColor));
  if (!disabled && !variant && !(field && (p.invalid || p.errorMessage))) return style;
  const { radius, borderWidth, paddingX, fontSize, weight } = style;
  return {
    radius: field && p.variant === "underlined" ? undefined : radius, paddingX, fontSize, weight,
    borderWidth: variant || (field && (p.invalid || p.errorMessage)) ? undefined : borderWidth,
    background: disabled && !variant ? style.disabled : undefined,
  };
}

function rulesFor(rules: Rules, color: (name: string) => string): ComponentStyles {
  const result: Record<string, (p: State) => Record<string, string>> = {};
  for (const [key, parts] of Object.entries(rules)) {
    if (!parts || !isStyleTarget(key)) continue;
    result[key] = p => {
      const slots: Record<string, string> = {};
      for (const [slot, value] of Object.entries(parts)) {
        const style = safeStyle(value, key, slot, p);
        const classes = partClasses(style, color);
        if (classes) slots[slot] = ((slots[slot] ?? "") + " " + classes).trim();
        if (slot === "class" && style.text && (key === "Button" || key === "Dialog")) {
          const ink = partClasses({ text: style.text }, color);
          if (key === "Button") slots.labelClass = ink;
          else slots.titleClass = slots.descriptionClass = ink;
        }
      }
      return slots;
    };
  }
  return result as ComponentStyles;
}

/** The local sheet contains only properties actually present in the project. */
export function projectStyles(project: Project, mode: ThemeAppearance): ComponentStyles {
  const rules: Rules = {};
  if (mode !== "highContrast") for (const [key, value] of Object.entries(project.design.overrides)) {
    if (!isStyleTarget(key) || !value || !Object.keys(value).length) continue;
    const { parts, ...root } = value;
    rules[key] = { [mainPart(key)]: root, ...parts };
  }
  return rulesFor(rules, palette(project, mode));
}

function familySheet(project: Project, name: StyleFamily, mode: ThemeAppearance) {
  const rule = project.design.families![name]!;
  const color = palette(project, mode);
  return familyStyles(name, (props, target, slot) => partClasses(safeStyle(rule, target, slot, props), color));
}

// The standalone editor previews two palettes in a single native window. Only
// its scoped preview needs explicit color values. Old drafts keep their v1 defaults.
function defaults(project: Project, mode: ThemeAppearance, scoped: boolean): ComponentStyles {
  const d = project.design;
  const legacy = !d.style || mode === "highContrast";
  const paint = legacy || scoped;
  const color = palette(project, mode);
  const type = [
    legacy || d.fontSize !== 14 ? "text-[" + d.fontSize + "px]" : "",
    legacy || d.lineHeight !== 22 ? "leading-[" + d.lineHeight + "px]" : "",
    legacy || d.weight !== "500" ? fontWeights[d.weight] : "",
  ].join(" ").trim();
  const border = legacy || d.border !== 1 ? "border-[" + d.border + "px]" : "";
  const rounded = legacy ? "rounded-[" + radius(project) + "px]" : "";
  if (!paint && !type && !border) return {};
  const frame = (fill: string, stroke: string) => [rounded, border,
    paint ? "bg-[" + color(fill) + "] border-[" + color(stroke) + "]" : ""].join(" ").trim();
  const label = (ink: string) => type + (paint ? " text-[" + color(ink) + "]" : "");
  return {
    Button: p => primary(p) && !p.disabled && !p.loading
      ? { class: frame("primary", legacy ? "border" : "primary"), labelClass: label("primary-foreground") }
      : { class: rounded },
    TextField: p => p.variant || p.color || p.disabled ? { class: p.variant === "underlined" ? "" : rounded } : {
      class: label("foreground") + " " + frame("card", p.invalid || p.errorMessage ? "destructive" : "input"),
      labelClass: label("foreground"),
    },
    Dialog: { class: frame(legacy ? "card" : "popover", "border"), titleClass: label("card-foreground"),
      descriptionClass: label(legacy ? "card-foreground" : "muted-foreground") },
  };
}

export function projectKits(project: Project, mode: ThemeAppearance, scoped = false): DesignKit[] {
  const d = project.design;
  if (mode === "highContrast") return [];
  const kits = d.style ? resolveStyle(d.style, { density: d.density, radius: radius(project), appearance: mode }) : [];
  const global = defaults(project, mode, scoped);
  if (Object.keys(global).length) kits.push({ name: "project:defaults", components: global });
  for (const name of styleFamilies) if (d.families?.[name]) {
    kits.push({ name: "family:" + name, components: familySheet(project, name, mode) });
  }
  if (d.primaryPill) kits.push({ name: "project:pill", components: {
    Button: p => primary(p) ? { class: "rounded-full px-6", labelClass: "font-semibold" } : undefined,
  } });
  kits.push({ name: "project:overrides", components: projectStyles(project, mode) });
  if (d.glassDialog) kits.push({ name: "project:glass", components: {
    Dialog: p => p.onConfirm ? undefined : { class: "p-0 border-0 bg-transparent" },
  } });
  return kits;
}

/** Mount at the root to set NSH's palette or inside a provider for a scoped component preview. */
export function ProjectTheme(props: {
  project: Project; mode: ThemeAppearance; reduced?: boolean; scoped?: boolean; renderLens?: Lens; children?: JSX.Element;
}) {
  const design = () => props.project.design;
  const env = createThemeEnvironment(() => ({
    appearance: props.mode, density: design().density, motion: props.reduced ? "reduced" : "normal", palette: props.project.theme,
  }));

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
    const layers = projectKits(props.project, props.mode, props.scoped);
    const dialog = layers.some(kit => kit.templates?.Dialog);
    return [...layers, { name: "project:settings", transitions: {
      enter: Math.round(d.enter / d.speed), exit: Math.round(d.exit / d.speed), easing: d.easing,
      control: d.transition === "none" ? 0 : Math.round((d.control ?? 280) / d.speed),
      page: d.transition, dialog: d.transition, preset: d.transition,
    }, templates: glass() ? templates : dialog ? undefined : standard }];
  });
  // A nested preview replaces the whole project kit, including overrides. In
  // contrast mode visual kits are suspended, so keep its fixed palette in scope.
  return <GlassProvider value={design().glass}>
    <ThemeProvider value={env} inheritKits={false} components={props.mode === "highContrast" ? defaults(props.project, props.mode, true) : undefined}
      kits={kits()}>{props.children}</ThemeProvider>
  </GlassProvider>;
}
