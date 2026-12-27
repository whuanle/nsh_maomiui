import { cleanup, context, untracked, type JSX } from "nsh";
import { createContext } from "./scope";

export type ServiceLifetime = "singleton" | "window" | "page" | "transient";

export interface ServiceRegistration {
  readonly token: ServiceToken<unknown>;
  readonly lifetime: ServiceLifetime;
  readonly create: (scope: ServiceScope) => unknown;
  readonly dispose?: (service: unknown) => void;
}

export interface ServiceToken<T> {
  readonly name: string;
  provide(create: (scope: ServiceScope) => T, lifetime?: ServiceLifetime, dispose?: (service: T) => void): ServiceRegistration;
}

export function createServiceToken<T>(name: string): ServiceToken<T> {
  if (!name.trim()) throw new Error("A service token needs a name");
  const token: ServiceToken<T> = {
    name,
    provide(create, lifetime = "singleton", dispose) {
      return { token, lifetime, create, dispose: dispose && (value => dispose(value as T)) };
    },
  };
  return token;
}

export interface ServiceScope {
  readonly kind: "application" | "window" | "page";
  get<T>(token: ServiceToken<T>): T;
  fork(kind: "window" | "page"): ServiceScope;
  dispose(): void;
}

export function createServiceScope(registrations: readonly ServiceRegistration[]): ServiceScope {
  const registry = new Map<ServiceToken<unknown>, ServiceRegistration>();
  for (const service of registrations) {
    if (registry.has(service.token)) throw new Error("Duplicate service: " + service.token.name);
    registry.set(service.token, service);
  }
  const resolving = new Set<ServiceToken<unknown>>();
  function create(kind: ServiceScope["kind"], parent?: ServiceScope, detach?: () => void): ServiceScope {
    const instances = new Map<ServiceToken<unknown>, unknown>();
    const children = new Set<ServiceScope>();
    const disposals: Array<() => void> = [];
    let disposed = false;
    const ensureAlive = () => { if (disposed) throw new Error("Service scope disposed: " + kind); };
    const scope: ServiceScope = {
      kind,
      get<T>(token: ServiceToken<T>): T {
        ensureAlive();
        const registration = registry.get(token);
        if (!registration) throw new Error("Unregistered service: " + token.name);
        const { lifetime } = registration;
        if (lifetime !== "transient" && lifetime !== "singleton" && kind !== lifetime) {
          if (parent && lifetime === "window") return parent.get(token);
          throw new Error(token.name + " requires a " + lifetime + " scope");
        }
        if (lifetime === "singleton" && parent) return parent.get(token);
        if (instances.has(token)) return instances.get(token) as T;
        if (resolving.has(token)) throw new Error("Circular service dependency: " + token.name);
        resolving.add(token);
        try {
          // Dependencies resolve from the owner's scope, preventing a singleton
          // from retaining its first caller's window or page.
          const instance = untracked(() => registration.create(scope)) as T;
          if (lifetime !== "transient") instances.set(token, instance);
          if (registration.dispose) disposals.push(() => registration.dispose!(instance));
          return instance;
        } finally {
          resolving.delete(token);
        }
      },
      fork(childKind) {
        ensureAlive();
        if (childKind === "window" && parent) return parent.fork("window");
        const child = create(childKind, scope, () => children.delete(child));
        children.add(child);
        return child;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        detach?.();
        const errors: unknown[] = [];
        for (const release of [...Array.from(children, child => child.dispose).reverse(), ...disposals.reverse()]) {
          try { release(); } catch (error) { errors.push(error); }
        }
        instances.clear();
        children.clear();
        disposals.length = 0;
        if (errors.length) throw new AggregateError(errors, "Service disposal failed");
      },
    };
    return scope;
  }
  return create("application");
}

export const ApplicationServices = createContext<ServiceScope | null>(null);
export const LocalServices = context<ServiceScope | null>(null);

export function useServiceScope() {
  const scope = LocalServices() ?? ApplicationServices();
  if (!scope) throw new Error("Services require an ApplicationProvider or ServiceProvider");
  return scope;
}

export function useService<T>(token: ServiceToken<T>): T {
  return useServiceScope().get(token);
}

export function ServiceBoundary(props: { scope: "page" | "window"; children?: JSX.Element }) {
  const parent = LocalServices() ?? ApplicationServices();
  if (!parent) return props.children;
  const owner = parent.fork(props.scope);
  cleanup(owner.dispose);
  return LocalServices.Provider({ value: owner, get children() { return props.children; } });
}
