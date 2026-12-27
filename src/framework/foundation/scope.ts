import { context, type Context, type JSX } from "nsh";

// Only explicitly shareable bindings cross a bridge. NSH owners, window refs,
// panel registration and feedback queues stay with the receiving tree.
export type ContextSnapshot = ReadonlyMap<symbol, unknown>;
export const scope = context<ContextSnapshot>(new Map());

export function createContext<T>(fallback: T): Context<T> {
  const key = Symbol();
  const read = () => {
    const bindings = scope();
    return bindings.has(key) ? bindings.get(key) as T : fallback;
  };
  read.Provider = (props: { value: T; children?: JSX.Element }) => {
    const bindings = new Map(scope());
    bindings.set(key, props.value);
    return scope.Provider({ value: bindings, get children() { return props.children; } });
  };
  return read;
}

export function useContext<T>(binding: Context<T>): T {
  return binding();
}

/** Capture during render. Signals and stores retain their identity across windows. */
export function captureContext(): ContextSnapshot {
  return scope();
}
