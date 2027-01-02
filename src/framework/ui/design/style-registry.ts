import { signal } from "nsh";
import type { DesignKit, ThemeAppearance, ThemeDensity } from "./theme";
import { composeComponentStyles, type ComponentStyles } from "./component-styles";
import type { StyleTarget } from "./style-parts";
import { macOSComponents, macOSTemplates, macOSRadii } from "./macos";
import { fluentComponents, fluentRadii, fluentTemplates } from "./fluent";
import { materialComponents, materialRadii, materialTemplates } from "./material";

export interface StyleReference { readonly id: string; readonly version: number }
export interface StyleContextValues {
  readonly appearance: ThemeAppearance;
  readonly density: ThemeDensity;
  readonly radius: number;
}
export type StyleRadii = Partial<Record<StyleTarget, Readonly<Record<string, number>>>>;
export interface ComponentStyle extends StyleReference {
  readonly label: string;
  readonly extends?: StyleReference;
  /** Numeric radii drive both rendering and the inherited values in the inspector. */
  readonly radii?: StyleRadii;
  /** Only application code supplies executable rules. Projects store a versioned reference. */
  readonly create: (context: StyleContextValues) => Omit<DesignKit, "name">;
}

export const defaultStyle = { id: "maomi", version: 1 } as const;
const builtin: ComponentStyle[] = [
  { ...defaultStyle, label: "Maomi", create: () => ({}) },
  { id: "macos", version: 1, label: "macOS", extends: defaultStyle, radii: macOSRadii, create: context => ({
    components: macOSComponents(context), templates: macOSTemplates, transitions: { control: 160, easing: "easeOut" },
  }) },
  { id: "fluent", version: 1, label: "Fluent", extends: defaultStyle, radii: fluentRadii, create: context => ({
    components: fluentComponents(context), templates: fluentTemplates, transitions: { control: 120, easing: "easeOut" },
  }) },
  { id: "material", version: 1, label: "Material", extends: defaultStyle, radii: materialRadii, create: context => ({
    components: materialComponents(context), templates: materialTemplates, transitions: { control: 200, easing: "easeOut" },
  }) },
  { id: "minimal", label: "Minimal", version: 1, extends: defaultStyle,
    radii: { Button: { class: 2 }, TextField: { class: 2 } },
    create: () => ({ components: {
      Button: { class: "shadow-none" }, Dialog: { titleClass: "font-semibold" },
      WindowTitleBar: { titleClass: "font-semibold" },
    } }),
  },
  { id: "square", label: "Square", version: 1, extends: { id: "minimal", version: 1 },
    radii: { Button: { class: 0 }, TextField: { class: 0 }, TextArea: { class: 0 }, SearchBox: { inputClass: 0 },
      Select: { triggerClass: 0, popupClass: 0 }, Combobox: { inputClass: 0, popupClass: 0 }, NumberInput: { inputClass: 0 },
      DatePicker: { triggerClass: 0 }, Dialog: { class: 0 }, Sheet: { class: 0 }, Popover: { class: 0 }, Menu: { class: 0 },
      Checkbox: { indicatorClass: 0 }, Tabs: { class: 0, itemClass: 0, indicatorClass: 0 },
      Switch: { trackClass: 0, thumbClass: 0 }, Slider: { indicatorClass: 0, rangeClass: 0, thumbClass: 0 } },
    create: () => {
      const flat = "shadow-none";
      const field = flat + " bg-muted border-0 border-b-2 border-foreground focus:border-ring";
      return { components: {
        Button: { class: flat, labelClass: "font-bold" },
        TextField: p => ({ class: p.invalid || p.disabled || p.errorMessage || p.variant || p.color ? flat : field }),
        TextArea: { class: flat }, SearchBox: { inputClass: flat },
        Select: p => ({ triggerClass: p.invalid || p.disabled || p.errorMessage || p.variant || p.color ? flat : field, popupClass: flat }),
        Combobox: { inputClass: flat, popupClass: flat }, NumberInput: { inputClass: flat }, DatePicker: { triggerClass: flat },
        Tabs: { class: flat + " border-2 border-foreground bg-card", itemClass: flat, indicatorClass: flat + " border-0" },
        Checkbox: { indicatorClass: flat }, Switch: { trackClass: flat, thumbClass: flat },
        Slider: { indicatorClass: flat, rangeClass: flat, thumbClass: flat },
        Dialog: { class: flat, titleClass: "font-bold" }, Sheet: { class: flat }, Popover: { class: flat }, Menu: { class: flat },
      } };
    },
  },
];

const registered = signal<readonly ComponentStyle[]>(builtin);
export function componentStyles() { return registered(); }
export function validStyleReference(ref: StyleReference) {
  return typeof ref.id === "string" && /^[a-z][a-z0-9._-]{0,79}$/.test(ref.id)
    && Number.isSafeInteger(ref.version) && ref.version > 0;
}
export function findStyle(ref: StyleReference) {
  return registered().find(item => item.id === ref.id && item.version === ref.version);
}

/** Resolve the exact chain or fall back as a unit. Never substitute another version. */
export function styleChain(ref: StyleReference = defaultStyle) {
  const chain: ComponentStyle[] = [];
  let cursor: StyleReference | undefined = ref;
  while (cursor) {
    const style = findStyle(cursor);
    if (!style || chain.includes(style)) return undefined;
    chain.unshift(style);
    cursor = style.extends;
  }
  return chain;
}

export function resolveStyle(ref: StyleReference, context: StyleContextValues): DesignKit[] {
  return (styleChain(ref) ?? [builtin[0]]).map(style => {
    const kit = style.create(context);
    if (!style.radii) return { ...kit, name: style.id };
    const shapes: Record<string, Record<string, string>> = {};
    for (const [target, parts] of Object.entries(style.radii)) {
      if (!parts) continue;
      shapes[target] = Object.fromEntries(Object.entries(parts).map(([slot, value]) => [slot, "rounded-[" + value + "px]"]));
    }
    return { ...kit, name: style.id, components: composeComponentStyles(kit.components, shapes as ComponentStyles) };
  });
}

/** Parents must already exist. Unregistering a parent suspends dependent styles until it returns. */
export function registerStyle(style: ComponentStyle) {
  const parents = style.extends && styleChain(style.extends);
  if (!validStyleReference(style) || !style.label.trim() || findStyle(style)
    || (style.extends && (!parents || parents.some(p => p.id === style.id))))
    throw Error("Duplicate style, invalid reference or missing base for " + style.id);
  const item = { ...style, extends: style.extends && { id: style.extends.id, version: style.extends.version } };
  registered.set([...registered(), item]);
  return () => registered.set(registered().filter(s => s !== item));
}
