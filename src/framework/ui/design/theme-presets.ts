import { colorScheme, computed } from "nsh";
import { createThemeEnvironment, type ThemeSettings } from "./theme";
import { composeComponentStyles } from "./component-styles";
import { macOSPalette } from "./macos";
import { fluentPalette } from "./fluent";
import { materialPalette } from "./material";
import { resolveStyle } from "./style-registry";

const presets = {
  fluent: { radius: 4, palette: fluentPalette },
  macos: { radius: 8, palette: macOSPalette },
  material: { radius: 14, palette: materialPalette },
  minimal: { radius: 2, light: "#273344", dark: "#d6e1ef" },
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
    const density = settings.density ?? (name === "material" ? "comfortable" : "standard");
    const appearance = settings.appearance ?? "system";
    const rules = appearance === "highContrast" ? [] : resolveStyle({ id: name, version: 1 }, {
      density, radius: style.radius, appearance: appearance === "system" ? colorScheme() : appearance,
    });
    return {
      appearance, density, motion: "normal",
      palette: { cssVars: {
        theme: { radius: style.radius + "px" },
        ...("palette" in style ? style.palette : {
          light: { primary: style.light, "primary-foreground": "#ffffff", ring: style.light },
          dark: { primary: style.dark, "primary-foreground": "#101623", ring: style.dark },
        }),
      } },
      ...settings, templates: Object.assign({}, ...rules.map(kit => kit.templates), settings.templates),
      components: composeComponentStyles(...rules.map(kit => kit.components), settings.components),
    };
  }));
}
