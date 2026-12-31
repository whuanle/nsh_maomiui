import { styledChildren, type TailwindProps } from "./tailwind";
import type { DataTableStyles } from "nsh/base";
import type { JSX, Theme } from "nsh";
import { cleanup, colorScheme, computed, effect, reduceMotion, setColorScheme, setTheme, token } from "nsh";
import type { MotionPreset } from "./motion";
import { TemplateContext, type ComponentTemplates } from "./templates";
import { createContext } from "../../foundation/scope";
import { StyleContext, useProviderStyles, type ComponentStyles } from "./component-styles";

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

const Transitions = createContext<Readonly<TransitionDefaults>>({});

export function ThemeProvider(source: TailwindProps & {
  /** Ordered, scoped layers installed at mount time. Local component rules take precedence. */
  kits?: readonly DesignKit[];
  value?: ThemeEnvironment;
  components?: ComponentStyles;
  templates?: ComponentTemplates;
  name?: string;
  children?: JSX.Element;
}) {
  const props = useProviderStyles("ThemeProvider", source);
  const parent = ThemeContext();
  const inherited = StyleContext();
  const theme = props.value ?? parent;
  const templates = { ...TemplateContext(), ...props.value?.templates };
  // setTheme and setColorScheme affect every NSH window in this engine.
  if (props.value && !inherited && parent === defaultTheme) bindNativeAppearance(theme);
  const sheets = [...(inherited ?? [])];
  if (props.value && "components" in theme) {
    sheets.push(Object.assign(computed(() => theme.components), { layer: props.name }));
  }
  let transitions: TransitionDefaults | undefined;
  for (const kit of props.kits ?? []) {
    if (kit.components) {
      sheets.push(Object.assign(() => theme.appearance === "highContrast" ? undefined : kit.components, { layer: kit.name }));
    }
    if (kit.templates) Object.assign(templates, kit.templates);
    if (kit.transitions) {
      transitions ??= { ...Transitions() };
      const { page, dialog, preset } = kit.transitions;
      if (page !== undefined) transitions.page = page;
      if (dialog !== undefined) transitions.dialog = dialog;
      if (preset !== undefined) transitions.preset = preset;
      for (const key of ["enter", "exit", "control"] as const) {
        const value = kit.transitions[key];
        if (value !== undefined && Number.isFinite(value) && value >= 0) transitions[key] = value;
      }
    }
  }
  Object.assign(templates, props.templates);
  if ("components" in props) sheets.push(Object.assign(() => props.components, { layer: props.name }));
  return ThemeContext.Provider({
    value: theme,
    get children() {
      return TemplateContext.Provider({
        value: templates,
        get children() {
          const content = () => StyleContext.Provider({ value: sheets, get children() { return styledChildren(props); } });
          return transitions ? Transitions.Provider({ value: transitions, get children() { return content(); } }) : content();
        },
      });
    },
  });
}

export function useTheme() {
  const theme = ThemeContext();
  return {
    transitions: Transitions(),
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
