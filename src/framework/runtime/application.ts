import { computed, signal } from "nsh";
import { createI18n, type I18n } from "../foundation/i18n";
import type { CommandAction } from "./commands";
import { createRouter, type Navigation, type Router } from "./router";
import { createServiceScope, type ServiceRegistration, type ServiceScope } from "./services";

export interface ModuleMenu {
  id: string;
  commands: readonly string[];
}

export interface ModuleContext {
  router: Router;
  services: ServiceScope;
  i18n: I18n;
}

export interface RuntimeModule {
  name: string;
  routes?: Readonly<Record<string, string>>;
  services?: readonly ServiceRegistration[];
  locales?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  commands?: (context: ModuleContext) => readonly CommandAction[];
  menus?: readonly ModuleMenu[];
  setup?: (context: ModuleContext) => void | (() => void);
}

export interface RuntimeOptions {
  modules: readonly RuntimeModule[];
  initial: string;
  locale?: string;
  fallbackLocale?: string;
  direction?: (locale: string) => "rtl" | "ltr";
  beforeEach?: (navigation: Navigation) => boolean | Promise<boolean>;
  onError?: (error: unknown) => void;
}

export interface Runtime extends ModuleContext {
  readonly commands: readonly CommandAction[];
  readonly menus: readonly ModuleMenu[];
  setLocale(locale: string): void;
  dispose(): void;
}

function createDictionary(options: RuntimeOptions) {
  const languages = new Map<string, Record<string, string>>();
  for (const module of options.modules) {
    for (const [locale, messages] of Object.entries(module.locales ?? {})) {
      const dict = languages.get(locale) ?? Object.create(null);
      for (const [key, text] of Object.entries(messages)) {
        if (Object.hasOwn(dict, key)) throw new Error("Duplicate message: " + locale + "/" + key);
        dict[key] = text;
      }
      languages.set(locale, dict);
    }
  }
  const locale = signal(options.locale ?? "zh-CN");
  const current = computed(() => createI18n({
    locale: locale(), direction: options.direction?.(locale()),
    messages: languages.get(locale()), fallbackMessages: languages.get(options.fallbackLocale ?? "zh-CN"),
  }));
  const i18n: I18n = {
    locale,
    direction: () => current().direction(),
    t: (key, params) => current().t(key, params),
    formatNumber: (n, options) => current().formatNumber(n, options),
    formatPercent: (n, options) => current().formatPercent(n, options),
    formatDate: (date, options) => current().formatDate(date, options),
    formatRelativeTime: (n, unit) => current().formatRelativeTime(n, unit),
    formatList: (values, options) => current().formatList(values, options),
  };
  return { i18n, setLocale: locale.set };
}

/** Validate the manifest before starting modules. Dispose in reverse registration order. */
export function createRuntime(options: RuntimeOptions): Runtime {
  const names = new Set<string>();
  const routes: Record<string, string> = Object.create(null);
  for (const module of options.modules) {
    if (!module.name.trim()) throw new Error("A module needs a name");
    if (names.has(module.name)) throw new Error("Duplicate module: " + module.name);
    names.add(module.name);
    for (const [name, path] of Object.entries(module.routes ?? {})) {
      if (Object.hasOwn(routes, name)) throw new Error("Duplicate route name: " + name);
      routes[name] = path;
    }
  }
  const router = createRouter({ routes, initial: options.initial, beforeEach: options.beforeEach, onError: options.onError });
  const { i18n, setLocale } = createDictionary(options);
  const services = createServiceScope(options.modules.flatMap(module => module.services ?? []));
  const context = { router, services, i18n };
  const releases: Array<() => void> = [services.dispose];
  function dispose() {
    const errors: unknown[] = [];
    for (const release of releases.splice(0).reverse()) {
      try { release(); } catch (error) { errors.push(error); }
    }
    if (errors.length) throw new AggregateError(errors, "Module shutdown failed");
  }
  try {
    const commands = options.modules.flatMap(module => module.commands?.(context) ?? []);
    const ids = new Set(commands.map(command => command.id));
    if (ids.size !== commands.length) throw new Error("Duplicate application command");
    const menus = options.modules.flatMap(module => module.menus ?? []);
    if (new Set(menus.map(menu => menu.id)).size !== menus.length) throw new Error("Duplicate application menu");
    for (const menu of menus) {
      for (const id of menu.commands) if (!ids.has(id)) throw new Error("Unknown menu command: " + id);
    }
    for (const module of options.modules) {
      const release = module.setup?.(context);
      if (release) releases.push(release);
    }
    return { ...context, commands, menus, setLocale, dispose };
  } catch (cause) {
    try { dispose(); } catch (error) { throw new AggregateError([cause, error], "Module startup failed"); }
    throw cause;
  }
}
