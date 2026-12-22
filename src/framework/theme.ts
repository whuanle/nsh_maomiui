import type { JSX } from "nsh";
import { cleanup, context, effect, setColorScheme, token } from "nsh";

export type ThemeAppearance = "light" | "dark" | "highContrast";
export type ThemeDensity = "compact" | "standard" | "comfortable";
export type ThemeMotion = "normal" | "reduced";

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

export interface ThemeEnvironment {
  appearance: ThemeAppearance;
  density: ThemeDensity;
  accent: string;
  motion: ThemeMotion;
  tokens: ThemeTokens;
}

const defaultTheme: ThemeEnvironment = {
  appearance: "light",
  density: "standard",
  accent: token("primary"),
  motion: "normal",
  tokens: {
    canvas: token("background"),
    base: token("card"),
    raised: token("popover"),
    selected: token("accent"),
    text: token("foreground"),
    textSecondary: token("muted-foreground"),
    border: token("border"),
    accent: token("primary"),
    accentText: token("primary-foreground"),
    danger: token("destructive"),
    ring: token("ring"),
    radiusControl: token("radius"),
  },
};

export const ThemeContext = context<ThemeEnvironment>(defaultTheme);

export function ThemeProvider(props: {
  value: ThemeEnvironment;
  children?: JSX.Element;
}) {
  effect(() => {
    setColorScheme(props.value.appearance === "highContrast" ? "system" : props.value.appearance);
  });
  cleanup(() => setColorScheme("system"));
  return ThemeContext.Provider({ value: props.value, children: props.children });
}

export function useTheme(): ThemeEnvironment {
  return ThemeContext();
}
