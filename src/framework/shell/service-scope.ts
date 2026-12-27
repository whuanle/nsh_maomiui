import { cleanup, context, type JSX } from "nsh";
import { createContext } from "../foundation/scope";
import type { ServiceScope, ServiceToken } from "../runtime/services";
export * from "../runtime/services";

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

export function ServiceBoundary(props: { scope: "page" | "window"; main?: boolean; children?: JSX.Element }) {
  const parent = LocalServices() ?? ApplicationServices();
  if (!parent) return props.children;
  if (props.main && parent.kind === "window") return props.children;
  const owner = parent.fork(props.scope);
  cleanup(owner.dispose);
  return LocalServices.Provider({ value: owner, get children() { return props.children; } });
}
