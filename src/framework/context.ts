import type { JSX } from "nsh";
import { context, platform } from "nsh";
import { ThemeProvider, type ThemeEnvironment } from "./theme";
import { I18nProvider, type I18n } from "./i18n";

export type PlatformOS = "windows" | "macos" | "linux" | "ios" | "android" | "web";

export interface PlatformEnvironment {
  os: PlatformOS;
  capabilities: readonly string[];
  scaleFactor: number;
  safeArea: { top: number; right: number; bottom: number; left: number };
}

export interface AppEnvironment {
  theme: ThemeEnvironment;
  locale: {
    locale: string;
    direction: "ltr" | "rtl";
    fallbackLocale: string;
    messages: Record<string, string>;
    i18n: I18n;
  };
  platform: PlatformEnvironment;
}

const defaultPlatform: PlatformEnvironment = {
  os: platform.os as PlatformOS,
  capabilities: [],
  scaleFactor: 1,
  safeArea: { top: 0, right: 0, bottom: 0, left: 0 },
};

export const PlatformContext = context<PlatformEnvironment>(defaultPlatform);

export function usePlatform(): PlatformEnvironment {
  return PlatformContext();
}

export function PlatformProvider(props: {
  value: PlatformEnvironment;
  children?: JSX.Element;
}) {
  return PlatformContext.Provider({ value: props.value, children: props.children });
}

export function EnvironmentProvider(props: {
  environment: AppEnvironment;
  children?: JSX.Element;
}) {
  return ThemeProvider({
    value: props.environment.theme,
    children: I18nProvider({
      value: props.environment.locale.i18n,
      children: PlatformProvider({
        value: props.environment.platform,
        children: props.children,
      }),
    }),
  });
}
