import { computed } from "nsh";
import { createThemeEnvironment, type ThemeSettings } from "./theme";
import type { ComponentStyles } from "./component-styles";

const presets = {
  fluent: { radius: 4, light: "#005fb8", dark: "#68b6ff", button: "rounded", panel: "rounded-lg" },
  macos: { radius: 8, light: "#0066cc", dark: "#72baff", button: "rounded-lg", panel: "rounded-2xl" },
  material: { radius: 14, light: "#6750a4", dark: "#d0bcff", button: "rounded-full px-6", panel: "rounded-3xl" },
  minimal: { radius: 2, light: "#273344", dark: "#d6e1ef", button: "rounded-sm shadow-none", panel: "rounded-sm" },
};

export type ThemePreset = keyof typeof presets;

/** Use a getter for settings that change without remounting the application. */
export function createPresetTheme(
  preset: ThemePreset | (() => ThemePreset),
  read: () => Partial<ThemeSettings> = () => ({}),
) {
  return createThemeEnvironment(computed<ThemeSettings>(() => {
    const name = typeof preset === "function" ? preset() : preset;
    const style = presets[name];
    const settings = read();
    const components: ComponentStyles = {
      Button: { class: style.button },
      TextField: { class: name === "material" ? "rounded-xl" : style.button.split(" ")[0] },
      Dialog: { class: style.panel, titleClass: "font-semibold" },
      Sheet: { class: style.panel },
      WindowTitleBar: { titleClass: "font-semibold" },
      ...settings.components,
    };
    return {
      appearance: "system", density: name === "material" ? "comfortable" : "standard", motion: "normal",
      palette: { cssVars: {
        theme: { radius: style.radius + "px" },
        light: { primary: style.light, "primary-foreground": "#ffffff", ring: style.light },
        dark: { primary: style.dark, "primary-foreground": "#101623", ring: style.dark },
      } },
      ...settings, components,
    };
  }));
}
