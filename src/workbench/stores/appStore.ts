import type { ThemeMotion } from "../../framework/ui/design/theme";
import { batch, computed, signal } from "nsh";
import type { Runtime } from "../../framework/runtime/application";
import { createRouter, type Router, type RouterOptions } from "../../framework/router";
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
  initial: ApplicationRoute | Runtime = "overview",
  beforeEach?: RouterOptions<ApplicationRoute>["beforeEach"],
) {
  const runtime = typeof initial === "string" ? undefined : initial;
  // Module registration erases route names. Check the workbench contract before narrowing it.
  if (runtime) {
    for (const [name, path] of Object.entries(applicationPaths)) {
      if (runtime.router.resolve(path)?.name !== name) throw new Error("Missing workbench route: " + name);
    }
  }
  const router = typeof initial === "string"
    ? createRouter<ApplicationRoute>({ routes: applicationPaths, initial: { name: initial }, beforeEach })
    : initial.router as Router<ApplicationRoute>;
  const sidebarVisible = signal(true);
  const navigation = computed<ShellNavigationState>(() => ({
    route: router.current().name, sidebarVisible: sidebarVisible(),
  }));
  const appearanceState = signal<Omit<ApplicationEnvironmentSnapshot, "locale">>({
    appearance: "light",
    density: "standard",
    motion: "normal",
  });

  const localLocale = runtime ? undefined : signal<ApplicationLocale>("zh-CN");
  const setLanguage = (locale: ApplicationLocale) => {
    if (runtime) runtime.setLocale(locale);
    else localLocale?.set(locale);
  };
  const environment = computed<ApplicationEnvironmentSnapshot>(() => ({
    ...appearanceState(),
    locale: (runtime?.i18n.locale() ?? localLocale?.()) === "en-US" ? "en-US" : "zh-CN",
  }));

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
      appearanceState.update((state) => ({ ...state, appearance }));
    },
    applyPreferences({ locale, density }: Preferences, source: "restore" | "save") {
      if (source === "save") preview = {};
      batch(() => {
        setLanguage(preview.locale ?? locale);
        appearanceState.update(state => ({ ...state, density: preview.density ?? density }));
      });
    },
    setDensity(density: ApplicationDensity) {
      preview.density = density;
      appearanceState.update((state) => ({ ...state, density }));
    },
    setMotion(motion: ThemeMotion) {
      appearanceState.update((state) => ({ ...state, motion }));
    },
    setLocale(locale: ApplicationLocale) {
      preview.locale = locale;
      setLanguage(locale);
    },
  };
}
