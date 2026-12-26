import type { ThemeMotion } from "../framework/theme";
import { signal } from "nsh";
import type { ApplicationRoute, ShellNavigationState } from "../domain/Shell";

export type { ApplicationRoute, ShellNavigationState } from "../domain/Shell";

export type ApplicationAppearance = "light" | "dark" | "highContrast";
export type ApplicationDensity = "compact" | "standard" | "comfortable";
export type ApplicationLocale = "zh-CN" | "en-US";

export interface ApplicationEnvironmentSnapshot {
  appearance: ApplicationAppearance;
  density: ApplicationDensity;
  locale: ApplicationLocale;
  motion: ThemeMotion;
}

export function createAppStore(initialRoute: ApplicationRoute = "overview") {
  const navigation = signal<ShellNavigationState>({ route: initialRoute, sidebarVisible: true });
  const environment = signal<ApplicationEnvironmentSnapshot>({
    appearance: "light",
    density: "standard",
    locale: "zh-CN",
    motion: "normal",
  });

  return {
    navigation,
    environment,
    navigate(route: ApplicationRoute) {
      navigation.update((state) => ({ ...state, route }));
    },
    setSidebarVisible(sidebarVisible: boolean) {
      navigation.update((state) => ({ ...state, sidebarVisible }));
    },
    setAppearance(appearance: ApplicationAppearance) {
      environment.update((state) => ({ ...state, appearance }));
    },
    setDensity(density: ApplicationDensity) {
      environment.update((state) => ({ ...state, density }));
    },
    setMotion(motion: ThemeMotion) {
      environment.update((state) => ({ ...state, motion }));
    },
    setLocale(locale: ApplicationLocale) {
      environment.update((state) => ({ ...state, locale }));
    },
  };
}
