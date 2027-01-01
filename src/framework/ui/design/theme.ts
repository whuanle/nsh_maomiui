import { styledChildren, type TailwindProps } from "./tailwind";
import type { DataTableStyles } from "nsh/base";
import type { Easing, JSX, Theme } from "nsh";
import { cleanup, colorScheme, computed, effect, reduceMotion, setColorScheme, setTheme, token } from "nsh";
import type { MotionPreset } from "./motion";
import { TemplateContext, type ComponentTemplates } from "./templates";
import { createContext } from "../../foundation/scope";
import { StyleContext, useProviderStyles, type ComponentStyles, type Sheet } from "./component-styles";

export type ThemeAppearance = "light" | "dark" | "highContrast";
export type ThemeDensity = "compact" | "standard" | "comfortable";
export type ThemeMotion = "normal" | "reduced";
type Sizes = Record<"small" | "medium" | "large", number>;

export interface DensityMetrics {
  control: Sizes;
  paddingX: Sizes;
  row: Sizes;
  gutter: number;
  panel: number;
}

const metrics: Record<ThemeDensity, DensityMetrics> = {
  compact: {
    control: { small: 24, medium: 28, large: 32 },
    paddingX: { small: 8, medium: 10, large: 12 },
    row: { small: 28, medium: 32, large: 36 },
    gutter: 12, panel: 12,
  },
  standard: {
    control: { small: 28, medium: 32, large: 40 },
    paddingX: { small: 10, medium: 12, large: 16 },
    row: { small: 32, medium: 36, large: 40 },
    gutter: 16, panel: 16,
  },
  comfortable: {
    control: { small: 32, medium: 36, large: 44 },
    paddingX: { small: 12, medium: 14, large: 18 },
    row: { small: 36, medium: 40, large: 44 },
    gutter: 24, panel: 20,
  },
};

export const typography = {
  caption: { fontSize: 11, lineHeight: 16 },
  body: { fontSize: 13, lineHeight: 20 },
  subtitle: { fontSize: 15, lineHeight: 22 },
  title: { fontSize: 18, lineHeight: 24 },
  heading: { fontSize: 22, lineHeight: 28 },
  display: { fontSize: 32, lineHeight: 40 },
};

// NSH has two schemes. The contrast palette overrides both, including native popups.
const contrastTheme: Theme = {
  cssVars: {
    theme: { radius: "6px" },
    light: {
      background: "#000000", foreground: "#ffffff",
      card: "#000000", "card-foreground": "#ffffff",
      popover: "#000000", "popover-foreground": "#ffffff",
      primary: "#ffff00", "primary-foreground": "#000000",
      secondary: "#1a1a1a", "secondary-foreground": "#ffffff",
      muted: "#202020", "muted-foreground": "#e6e6e6",
      accent: "#003d66", "accent-foreground": "#ffffff",
      destructive: "#ff8899", "destructive-foreground": "#000000",
      border: "#ffffff", input: "#ffffff", ring: "#00ffff",
      "chart-1": "#ffff00", "chart-2": "#5aff93", "chart-3": "#00ffff",
      "chart-4": "#ffcc66", "chart-5": "#ff8899",
    },
  },
};

// Read NSH tokens at the point of use so a theme change invalidates the bound style.
const tokens = {
  get canvas() { return token("background"); },
  get base() { return token("card"); },
  get raised() { return token("popover"); },
  get selected() { return token("accent"); },
  get text() { return token("foreground"); },
  get textSecondary() { return token("muted-foreground"); },
  get border() { return token("border"); },
  get accent() { return token("primary"); },
  get accentText() { return token("primary-foreground"); },
  get danger() { return token("destructive"); },
  get ring() { return token("ring"); },
  get radiusControl() { return token("radius"); },
};
export interface ThemeTokens {
  canvas: string;
  base: string;
  raised: string;
  selected: string;
  text: string;
  textSecondary: string;
  border: string;
  accent: string;
  accentText: string;
  danger: string;
  ring: string;
  radiusControl: number;
}

export interface ThemeSettings {
  appearance: ThemeAppearance | "system";
  density: ThemeDensity;
  motion: ThemeMotion;
  components?: ComponentStyles;
  palette?: Theme;
  templates?: ComponentTemplates;
}

export interface ThemeEnvironment extends ThemeSettings {
  appearance: ThemeAppearance;
  readonly preferredAppearance?: ThemeSettings["appearance"];
  accent: string;
  tokens: ThemeTokens;
}

export function createThemeEnvironment(read: () => ThemeSettings): ThemeEnvironment {
  return {
    get preferredAppearance() { return read().appearance; },
    get appearance() {
      const mode = read().appearance;
      return mode === "system" ? colorScheme() : mode;
    },
    get palette() { return read().palette; },
    get templates() { return read().templates; },
    get density() { return read().density; },
    get motion() { return reduceMotion() ? "reduced" : read().motion; },
    get components() { return read().components; },
    get accent() { return tokens.accent; },
    tokens,
  };
}

const defaultTheme = createThemeEnvironment(() => ({ appearance: "light", density: "standard", motion: "normal" }));
export const ThemeContext = createContext<ThemeEnvironment>(defaultTheme);

function bindNativeAppearance(theme: ThemeEnvironment) {
  const appearance = computed(() => theme.preferredAppearance ?? theme.appearance);
  effect(() => {
    const mode = appearance();
    setTheme(mode === "highContrast" ? contrastTheme : theme.palette ?? null);
    setColorScheme(mode === "highContrast" ? "dark" : mode);
  });
  cleanup(() => {
    setTheme(null);
    setColorScheme("system");
  });
}

export interface TransitionDefaults {
  page?: MotionPreset | "auto";
  dialog?: "slide" | "fade" | "none";
  preset?: MotionPreset;
  easing?: Easing;
  /** Default times in milliseconds. Zero disables the corresponding transition. */
  enter?: number;
  exit?: number;
  control?: number;
}

/** Reusable contributions to the native UI. A kit may supply just one of these. */
export interface DesignKit {
  readonly name: string;
  readonly components?: ComponentStyles;
  readonly templates?: ComponentTemplates;
  readonly transitions?: TransitionDefaults;
}

export interface KitScope {
  /** Filter inherited kits before installing this scope's own kits. */
  inheritKits?: boolean;
  excludeKits?: readonly string[];
  kits?: readonly DesignKit[];
}

interface ThemeLayer {
  kit?: string;
  sheet?: Sheet;
  templates?: ComponentTemplates;
  transitions?: TransitionDefaults;
}

const Layers = createContext<() => readonly ThemeLayer[]>(() => []);
const Transitions = createContext<Readonly<TransitionDefaults>>({});

function resolveTransitions(layers: readonly ThemeLayer[]) {
  const result: TransitionDefaults = {};
  for (const { transitions } of layers) {
    if (!transitions) continue;
    const { page, dialog, preset } = transitions;
    if (transitions.easing !== undefined) result.easing = transitions.easing;
    if (page !== undefined) result.page = page;
    if (dialog !== undefined) result.dialog = dialog;
    if (preset !== undefined) result.preset = preset;
    for (const key of ["enter", "exit", "control"] as const) {
      const value = transitions[key];
      if (value !== undefined && Number.isFinite(value) && value >= 0) result[key] = value;
    }
  }
  return result;
}

export function ThemeProvider(source: TailwindProps & KitScope & {
  value?: ThemeEnvironment;
  components?: ComponentStyles;
  templates?: ComponentTemplates;
  name?: string;
  children?: JSX.Element;
}) {
  const props = useProviderStyles("ThemeProvider", source);
  const parent = ThemeContext();
  const inherited = Layers();
  const theme = props.value ?? parent;
  // NSH color and palette setters affect every window in the engine.
  if (props.value && !StyleContext() && parent === defaultTheme) bindNativeAppearance(theme);

  // Keep context identities stable. Filtering whole layers removes templates and motion
  // alongside styles, without accidentally removing a named non-kit sheet.
  const layers = computed<readonly ThemeLayer[]>(() => {
    const kits = props.kits ?? [];
    const removed = new Set([...(props.excludeKits ?? []), ...kits.map(kit => kit.name)]);
    const result = inherited().filter(layer => layer.kit === undefined ||
      (props.inheritKits !== false && !removed.has(layer.kit)));
    if (props.value) result.push({
      sheet: Object.assign(() => theme.components, { layer: props.name }),
      templates: theme.templates,
    });
    // The last occurrence replaces the entire earlier kit, even across scopes.
    for (let i = 0; i < kits.length; i++) {
      const kit = kits[i];
      if (kits.findLastIndex(other => other.name === kit.name) !== i) continue;
      result.push({ kit: kit.name, transitions: kit.transitions, templates: kit.templates,
        sheet: kit.components ? Object.assign(() => kit.components, { layer: kit.name }) : undefined });
    }
    if ("components" in props || "templates" in props) result.push({
      sheet: "components" in props ? Object.assign(() => props.components, { layer: props.name }) : undefined,
      templates: props.templates,
    });
    return result;
  });
  const visual = computed(() => theme.appearance === "highContrast"
    ? layers().filter(layer => layer.kit === undefined) : layers());
  const sheets = computed(() => visual().flatMap(layer => layer.sheet ? [layer.sheet] : []));
  const templates = computed(() => {
    const merged: ComponentTemplates = {};
    for (const layer of visual()) Object.assign(merged, layer.templates);
    return merged;
  });
  const motion = computed(() => resolveTransitions(layers()));
  const transitions: TransitionDefaults = {
    get page() { return motion().page; },
    get dialog() { return motion().dialog; },
    get preset() { return motion().preset; },
    get easing() { return motion().easing; },
    get enter() { return motion().enter; },
    get exit() { return motion().exit; },
    get control() { return motion().control; },
  };
  return ThemeContext.Provider({
    value: theme,
    get children() {
      return Layers.Provider({ value: layers, get children() {
        return TemplateContext.Provider({ value: templates, get children() {
          return StyleContext.Provider({ value: sheets, get children() {
            return Transitions.Provider({ value: transitions, get children() { return styledChildren(props); } });
          } });
        } });
      } });
    },
  });
}

export function useTheme() {
  const theme = ThemeContext();
  const layers = Layers();
  return {
    transitions: Transitions(),
    /** Effective visual kits at this location. High contrast suspends their visual rules. */
    hasKit: (name: string) => theme.appearance !== "highContrast" && layers().some(layer => layer.kit === name),
    get metrics() { return metrics[theme.density]; },
    get appearance() { return theme.appearance; },
    get density() { return theme.density; },
    get motion() { return theme.motion; },
    get tokens() { return theme.tokens; },
    get accent() { return theme.accent; },
  };
}

export function dataTableStyles(): DataTableStyles {
  const header = { ...typography.body, backgroundColor: token("secondary"), color: token("foreground") };
  return {
    root: { ...typography.body, backgroundColor: token("card"), color: token("foreground") },
    header,
    headerCell: header,
    headerContent: { ...typography.body, color: token("foreground"), fontWeight: "600" },
    row: { borderBottomWidth: 1, borderColor: token("border") },
    rowHover: { backgroundColor: token("muted") },
    rowSelected: { backgroundColor: token("accent") },
    cell: { ...typography.body, color: token("foreground") },
    cellSelected: { color: token("accent-foreground") },
    cellActive: { borderColor: token("ring"), borderWidth: 1 },
  };
}
