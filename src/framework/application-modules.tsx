import { cleanup, computed, resource, signal, View, type JSX } from "nsh";
import { CommandScope, type CommandAction } from "./commands";
import { useProviderStyles, type ComponentStyles } from "./component-styles";
import { createI18n, I18nProvider, type I18n } from "./i18n";
import { createRouter, RouterView, type Navigation, type RouteLocation, type RoutePages, type Router } from "./router";
import { createContext } from "./scope";
import {
  ApplicationServices, createServiceScope, LocalServices, ServiceBoundary, type ServiceRegistration, type ServiceScope,
} from "./service-scope";
import { styledChildren, type TailwindProps } from "./tailwind";
import { ThemeProvider, type ThemeEnvironment } from "./theme";

export {
  createServiceToken, useService, useServiceScope, type ServiceScope, type ServiceToken, type ServiceLifetime,
  type ServiceRegistration,
} from "./service-scope";

export interface ModuleMenu {
  id: string;
  commands: readonly string[];
}

interface ModuleContext {
  router: Router;
  services: ServiceScope;
  i18n: I18n;
}

export interface ApplicationModule {
  name: string;
  routes?: Readonly<Record<string, string>>;
  pages?: RoutePages<string>;
  /** The first visit shares one in-flight load. A failed load is retryable. */
  loadPages?: () => Promise<RoutePages<string>>;
  services?: readonly ServiceRegistration[];
  locales?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Only applies to the module's own pages. */
  styles?: ComponentStyles;
  commands?: (context: ModuleContext) => readonly CommandAction[];
  menus?: readonly ModuleMenu[];
  setup?: (context: ModuleContext) => void | (() => void);
}

export interface ApplicationOptions {
  modules: readonly ApplicationModule[];
  initial: string;
  locale?: string;
  fallbackLocale?: string;
  direction?: (locale: string) => "rtl" | "ltr";
  theme?: ThemeEnvironment;
  beforeEach?: (navigation: Navigation) => boolean | Promise<boolean>;
  onError?: (error: unknown) => void;
  loading?: () => JSX.Element;
  loadError?: (error: unknown, retry: () => void) => JSX.Element;
}

export interface ApplicationRuntime extends ModuleContext {
  readonly pages: RoutePages<string>;
  readonly commands: readonly CommandAction[];
  readonly menus: readonly ModuleMenu[];
  readonly theme?: ThemeEnvironment;
  setLocale(locale: string): void;
  dispose(): void;
}

export function defineModule(module: ApplicationModule): ApplicationModule {
  if (!module.name.trim()) throw new Error("A module needs a name");
  if (module.pages && module.loadPages) throw new Error("Specify pages or loadPages: " + module.name);
  return module;
}

function createDictionary(options: ApplicationOptions) {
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

function modulePages(module: ApplicationModule, options: ApplicationOptions) {
  const names = Object.keys(module.routes ?? {});
  function validate(pages: RoutePages<string>) {
    for (const name of names) {
      if (!Object.hasOwn(pages, name) || typeof pages[name] !== "function") {
        throw new Error("Missing page: " + module.name + "/" + name);
      }
    }
    return pages;
  }
  let pages = module.loadPages ? undefined : validate(module.pages ?? {});
  let pending: Promise<RoutePages<string>> | undefined;
  function load() {
    pending ??= Promise.resolve().then(() => module.loadPages!()).then(validate)
      .then(loaded => pages = loaded).finally(() => { pending = undefined; });
    return pending;
  }
  function Lazy(props: { route: RouteLocation }) {
    const content = resource(load);
    const render = () => {
      if (content.loading()) return options.loading?.();
      if (content.state() === "errored") {
        const retry = () => content.refetch();
        if (options.loadError) return options.loadError(content.error(), retry);
        throw content.error();
      }
      return content()?.[props.route.name](props.route);
    };
    return <View style={{ flexGrow: 1, flexShrink: 1, minHeight: 0 }}>{render()}</View>;
  }
  return (route: RouteLocation) => {
    const render = () => pages ? pages[route.name](route) : <Lazy route={route} />;
    return module.styles
      ? <ThemeProvider components={module.styles} name={module.name}>{render()}</ThemeProvider>
      : render();
  };
}

/** Validate the manifest before starting modules. Dispose in reverse registration order. */
export function createApplication(options: ApplicationOptions): ApplicationRuntime {
  const names = new Set<string>();
  const routes: Record<string, string> = Object.create(null);
  const pages: RoutePages<string> = Object.create(null);
  for (const item of options.modules) {
    const module = defineModule(item);
    if (names.has(module.name)) throw new Error("Duplicate module: " + module.name);
    names.add(module.name);
    const render = modulePages(module, options);
    for (const [name, path] of Object.entries(module.routes ?? {})) {
      if (Object.hasOwn(routes, name)) throw new Error("Duplicate route name: " + name);
      routes[name] = path;
      pages[name] = render;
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
    return { ...context, pages, commands, menus, setLocale, theme: options.theme, dispose };
  } catch (cause) {
    try { dispose(); } catch (error) { throw new AggregateError([cause, error], "Module startup failed"); }
    throw cause;
  }
}

const ApplicationContext = createContext<ApplicationRuntime | null>(null);

export function useApplication() {
  const app = ApplicationContext();
  if (!app) throw new Error("useApplication requires an ApplicationProvider");
  return app;
}

function ServiceRoot(props: { root: ServiceScope; children?: JSX.Element }) {
  return (
    <ApplicationServices.Provider value={props.root}>
      <LocalServices.Provider value={props.root}>
        <ServiceBoundary scope="window">{props.children}</ServiceBoundary>
      </LocalServices.Provider>
    </ApplicationServices.Provider>
  );
}

/** A standalone root for components used outside a full application. */
export function ServiceProvider(source: TailwindProps & { services: readonly ServiceRegistration[]; children?: JSX.Element }) {
  const props = useProviderStyles("ServiceProvider", source);
  const root = createServiceScope(props.services);
  cleanup(root.dispose);
  return <ServiceRoot root={root}>{styledChildren(props)}</ServiceRoot>;
}

/** Owns one runtime. Window adapters create child window scopes as needed. */
export function ApplicationProvider(source: TailwindProps & { app: ApplicationRuntime; children?: JSX.Element }) {
  const props = useProviderStyles("ApplicationProvider", source);
  const app = props.app;
  cleanup(app.dispose);
  return (
    <ApplicationContext.Provider value={app}>
      <ServiceRoot root={app.services}>
        <ThemeProvider value={app.theme}>
          <I18nProvider value={app.i18n}>
            <CommandScope commands={app.commands}>
              {"children" in props ? styledChildren(props) :
                <RouterView router={app.router} pages={app.pages} class={props.class} classList={props.classList} />}
            </CommandScope>
          </I18nProvider>
        </ThemeProvider>
      </ServiceRoot>
    </ApplicationContext.Provider>
  );
}
