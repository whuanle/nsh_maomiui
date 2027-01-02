import { computed, untracked, type JSX } from "nsh";
import { createContext } from "../../foundation/scope";
import type { TailwindProps } from "./tailwind";

// Type-only references keep optional native controls out of the core bundle.
type Library = typeof import("../../index") & typeof import("../../platform") & typeof import("../../experimental")
  & Pick<typeof import("nsh/base"), "Editor" | "DiffView" | "TextView" | "EmojiPicker" | "RichEditor" | "Terminal">
  & Pick<typeof import("nsh"), "Video" | "WebView" | "Shader" | "ShaderEffect" | "ShaderTransition">
  & Omit<typeof import("nsh/base/plot"), "Grid">
  & { PlotGrid: typeof import("nsh/base/plot").Grid };

type ClassKeys<P> = Extract<keyof P, "class" | "classList" | "classes" | `${string}Class`>;
type ExtraSlots = {
  Plot: { statusClass?: string; statusLabelClass?: string };
  Notify: { progressClass?: string };
};
type StylesOf<K, P> = Pick<P, ClassKeys<P>> & (K extends keyof ExtraSlots ? ExtraSlots[K] : {});
type Rule<K, P> = StylesOf<K, P> | ((props: Readonly<P>) => StylesOf<K, P> | undefined);

/** Only style props can be supplied by a sheet. Event handlers and data stay on the instance. */
export type ComponentStyles = {
  [K in keyof Library as K extends Capitalize<string>
    ? Library[K] extends (props: infer P) => unknown
      ? "class" extends keyof P ? K : never
      : never
    : never]?: Library[K] extends (props: infer P) => unknown ? Rule<K, P> : never;
} & { [name: `custom:${string}`]: unknown };

type ComponentName = Extract<keyof Library, Capitalize<string>>;
export type Sheet = (() => ComponentStyles | undefined) & { layer?: string };
export const StyleContext = createContext<(() => readonly Sheet[]) | null>(null);

type Classes = Record<string, string | null | undefined>;
type Style = TailwindProps & { classes?: Classes };

function mergeClasses(layers: readonly Style[], own?: Classes) {
  const merged: Classes = Object.create(null);
  for (const layer of [...layers, { classes: own }]) {
    if (!layer.classes) continue;
    for (const [key, value] of Object.entries(layer.classes)) {
      if (value) merged[key] = merged[key] ? merged[key] + " " + value : value;
    }
  }
  return Object.keys(merged).length ? merged : undefined;
}

function resolveRule(sheet: ComponentStyles | undefined, name: string, props: object) {
  const rule = sheet?.[name as keyof ComponentStyles] ?? (name === "PlotGrid" ? sheet?.Grid : undefined);
  return typeof rule === "function" ? Reflect.apply(rule, undefined, [props]) : rule;
}

function resolveStyles(sheets: readonly Sheet[], name: string, props: object) {
  const result: Style[] = [];
  for (const sheet of sheets) {
    const style = resolveRule(sheet(), name, props);
    if (style) result.push(style as Style);
  }
  return result;
}

/** Compose partial sheets when a single ComponentStyles value is needed.
 * Overlapping rules receive the same instance and merge per slot, like provider layers. */
export function composeComponentStyles(...sources: (ComponentStyles | undefined)[]): ComponentStyles {
  const result: Record<string, unknown> = {};
  const sheets = sources.filter((value): value is ComponentStyles => !!value);
  for (const name of new Set(sheets.flatMap(sheet => Object.keys(sheet)))) {
    const matched = sheets.filter(sheet => sheet[name as keyof ComponentStyles]);
    if (matched.length < 2) {
      result[name] = matched[0]?.[name as keyof ComponentStyles];
      continue;
    }
    result[name] = (props: object) => {
      const rules = matched.map(sheet => resolveRule(sheet, name, props)).filter(Boolean) as Style[];
      if (!rules.length) return undefined;
      const slots = new Set(rules.flatMap(rule => Object.keys(rule)).filter(key => key !== "class" && key !== "classList"));
      return styledProps({}, [...slots], () => rules);
    };
  }
  return result as ComponentStyles;
}

/** Inspect the actual matched rules in cascade order, without changing the component. */
export function useStyleTrace(name: string, instance: object) {
  const sheets = StyleContext() ?? (() => []);
  return computed(() => sheets().map((sheet, index) => ({
    layer: sheet.layer ?? String(index + 1),
    rule: resolveRule(sheet(), name, instance) as Readonly<Record<string, unknown>> | undefined,
  })));
}

/** The generated rule uses a private namespace so it cannot shadow a built-in component. */
export function defineStyledComponent<P extends TailwindProps>(
  name: string, slots: readonly ClassKeys<P>[], render: (props: P) => JSX.Element,
) {
  if (!name.trim()) throw new Error("A styled component needs a name");
  const key = ("custom:" + name) as `custom:${string}`;
  function Component(props: P) {
    const sheets = StyleContext();
    if (!sheets) return render(props);
    return render(styledProps(props, slots, computed(() => resolveStyles(sheets(), key, props))));
  }
  return Object.assign(Component, {
    styles: (rule: Rule<"custom", P>): ComponentStyles => ({ [key]: rule }),
    styleKey: key,
    styleSlots: ["class", ...slots] as const,
  });
}

export function useComponentStyles<P extends object>(
  name: ComponentName, props: P, ...slots: ClassKeys<P>[]
): P {
  const sheets = StyleContext();
  if (!sheets) return props;
  return styledProps(props, slots, computed(() => resolveStyles(sheets(), name, props)));
}

/** Resolve once when a message leaves the page and enters its window's queue. */
export function feedbackProps<P extends object>(
  sheets: readonly Sheet[], name: ComponentName, props: P, slots: ClassKeys<P>[]
): P {
  const styles = resolveStyles(sheets, name, props);
  return styles.length ? styledProps(props, slots, () => styles) : props;
}

/** Preserve lazy children, refs and controlled getters. Only declared style slots are replaced. */
function styledProps<P extends object>(props: P, slots: readonly string[], layers: () => Style[]): P {
  const own = props as Style;
  const descriptors: PropertyDescriptorMap = Object.getOwnPropertyDescriptors(props);
  const keys: string[] = ["class", ...slots];
  for (const key of keys) {
    descriptors[key] = {
      enumerable: true,
      get() {
        const styles = layers();
        if (!styles.length) return Reflect.get(props, key);
        if (key === "classes") return mergeClasses(styles, own.classes);
        const parts: string[] = [];
        for (const style of styles) {
          const value = Reflect.get(style, key);
          if (typeof value === "string") parts.push(value);
          if (key === "class" && style.classList) {
            for (const [utility, enabled] of Object.entries(style.classList)) {
              if (enabled) parts.push(utility);
            }
          }
        }
        const value = Reflect.get(props, key);
        if (!parts.length) return value;
        if (typeof value === "string") parts.push(value);
        return parts.join(" ");
      },
    };
  }
  return Object.defineProperties({}, descriptors) as P;
}

// A class on a hostless provider creates a layout node. Decide its presence
// once, as StyledContent does for explicit props, to keep children mounted.
export function useProviderStyles<P extends TailwindProps>(name: ComponentName, props: P): P {
  const sheets = StyleContext();
  if (!sheets || !untracked(() => sheets().some(sheet => sheet()?.[name as keyof ComponentStyles]))) return props;
  return useComponentStyles(name, props);
}

/** Forward static host APIs (e.g. WebView.available) and generic component signatures. */
export function withComponentStyles<C extends (props: never) => JSX.Element>(
  name: ComponentName, component: C, ...slots: ClassKeys<Parameters<C>[0]>[]
): C {
  return new Proxy(component, {
    apply(target, receiver, [props]) {
      return Reflect.apply(target, receiver, [useComponentStyles<Parameters<C>[0]>(name, props, ...slots)]);
    },
  });
}
