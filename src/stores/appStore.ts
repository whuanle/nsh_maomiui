import type { ThemeMotion } from "../framework/theme";
import { computed, signal } from "nsh";
import { createRouter, type RouterOptions } from "../framework/router";
import { applicationPaths, type ApplicationRoute, type ShellNavigationState } from "../domain/Shell";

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

export function createAppStore(
  initialRoute: ApplicationRoute = "overview",
  beforeEach?: RouterOptions<ApplicationRoute>["beforeEach"],
) {
  const router = createRouter({ routes: applicationPaths, initial: { name: initialRoute }, beforeEach });
  const sidebarVisible = signal(true);
  const navigation = computed<ShellNavigationState>(() => ({
    route: router.current().name, sidebarVisible: sidebarVisible(),
  }));
  const environment = signal<ApplicationEnvironmentSnapshot>({
    appearance: "light",
    density: "standard",
    locale: "zh-CN",
    motion: "normal",
  });

  type Preferences = Pick<ApplicationEnvironmentSnapshot, "locale" | "density">;
  let preview: Partial<Preferences> = {};

  return {
    router,
    navigation,
    environment,
    navigate(route: ApplicationRoute) {
      return router.push({ name: route });
    },
    setSidebarVisible: sidebarVisible.set,
    setAppearance(appearance: ApplicationAppearance) {
      environment.update((state) => ({ ...state, appearance }));
    },
    applyPreferences({ locale, density }: Preferences, source: "restore" | "save") {
      if (source === "save") preview = {};
      environment.update((state) => ({ ...state, locale, density, ...preview }));
    },
    setDensity(density: ApplicationDensity) {
      preview.density = density;
      environment.update((state) => ({ ...state, density }));
    },
    setMotion(motion: ThemeMotion) {
      environment.update((state) => ({ ...state, motion }));
    },
    setLocale(locale: ApplicationLocale) {
      preview.locale = locale;
      environment.update((state) => ({ ...state, locale }));
    },
  };
}
