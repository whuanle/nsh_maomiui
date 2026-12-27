import { cleanup, resource, View, type JSX } from "nsh";
import { CommandScope } from "../ui/command-scope";
import { useProviderStyles, type ComponentStyles } from "../ui/design/component-styles";
import { I18nProvider } from "../ui/design/i18n";
import type { RouteLocation } from "../runtime/router";
import { RouterView, type RoutePages } from "./router-view";
import { createContext } from "../foundation/scope";
import {
  ApplicationServices, createServiceScope, LocalServices, type ServiceRegistration, type ServiceScope,
} from "./service-scope";
import { styledChildren, type TailwindProps } from "../ui/design/tailwind";
import { ThemeProvider, type ThemeEnvironment } from "../ui/design/theme";
import { createRuntime, type Runtime, type RuntimeModule, type RuntimeOptions } from "../runtime/application";

export {
  createServiceToken, useService, useServiceScope, type ServiceScope, type ServiceToken, type ServiceLifetime,
  type ServiceRegistration,
} from "./service-scope";

export type { ModuleMenu } from "../runtime/application";

export interface ApplicationModule extends RuntimeModule {
  pages?: RoutePages<string>;
  /** The first visit shares one in-flight load. A failed load is retryable. */
  loadPages?: () => Promise<RoutePages<string>>;
  /** Only applies to the module's own pages. */
  styles?: ComponentStyles;
}

export interface ApplicationOptions extends RuntimeOptions {
  modules: readonly ApplicationModule[];
  theme?: ThemeEnvironment;
  loading?: () => JSX.Element;
  loadError?: (error: unknown, retry: () => void) => JSX.Element;
}

export interface ApplicationRuntime extends Runtime {
  readonly pages: RoutePages<string>;
  readonly theme?: ThemeEnvironment;
}

export function defineModule(module: ApplicationModule): ApplicationModule {
  if (!module.name.trim()) throw new Error("A module needs a name");
  if (module.pages && module.loadPages) throw new Error("Specify pages or loadPages: " + module.name);
  return module;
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

/** Validate page factories before starting any module side effects. */
export function createApplication(options: ApplicationOptions): ApplicationRuntime {
  const pages: RoutePages<string> = Object.create(null);
  for (const item of options.modules) {
    const module = defineModule(item);
    const render = modulePages(module, options);
    for (const name of Object.keys(module.routes ?? {})) pages[name] = render;
  }
  const runtime = createRuntime(options);
  try {
    return { ...runtime, pages, theme: options.theme };
  } catch (cause) {
    try { runtime.dispose(); } catch (error) { throw new AggregateError([cause, error], "Module startup failed"); }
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
  // The embedded application and an explicit main window share this scope.
  const main = props.root.fork("window");
  cleanup(main.dispose);
  return (
    <ApplicationServices.Provider value={props.root}>
      <LocalServices.Provider value={main}>{props.children}</LocalServices.Provider>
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
