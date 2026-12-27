import { effect, lifecycle, signal, untracked, type JSX } from "nsh";
import { useProviderStyles } from "./component-styles";
import { createContext } from "./scope";
import { styledChildren, type TailwindProps } from "./tailwind";
import { useWindowContext } from "./window-context";

export interface DiagnosticEvent {
  readonly name: string;
  readonly time: number;
  readonly windowId?: string;
  readonly status: "event" | "success" | "failure";
  readonly durationMs?: number;
}

export interface DiagnosticsOptions {
  /** Zero forwards events to the sink without retaining history. */
  capacity?: number;
  onEvent?(event: DiagnosticEvent): void | Promise<void>;
}

export interface Diagnostics {
  events(): readonly DiagnosticEvent[];
  clear(): void;
  record(name: string): void;
  measure<T>(name: string, action: () => T | Promise<T>): Promise<T>;
  forWindow(windowId: string): Diagnostics;
}

/** Only names and timing are collected. Arguments, values and exceptions stay with the caller. */
export function createDiagnostics(options: DiagnosticsOptions = {}): Diagnostics {
  const capacity = options.capacity ?? 100;
  if (!Number.isSafeInteger(capacity) || capacity < 0) throw new RangeError("Invalid diagnostics capacity");
  const events = signal<readonly DiagnosticEvent[]>([]);
  function publish(event: DiagnosticEvent) {
    if (capacity) events.update(previous => [...previous, event].slice(-capacity));
    if (!options.onEvent) return;
    // A failing observer must never replace the measured result or exception.
    try {
      const result = untracked(() => options.onEvent?.(event));
      if (result) void result.catch(() => {});
    } catch { /* The observer is isolated from the application. */ }
  }
  function forWindow(windowId?: string): Diagnostics {
    return {
      events, forWindow,
      clear: () => events.set([]),
      record: name => publish({ name, time: Date.now(), windowId, status: "event" }),
      async measure(name, action) {
        const time = Date.now();
        const start = performance.now();
        let status: DiagnosticEvent["status"] = "failure";
        try {
          const result = await action();
          status = "success";
          return result;
        } finally {
          publish({ name, time, windowId, status, durationMs: performance.now() - start });
        }
      },
    };
  }
  return forWindow();
}

const inactive: Diagnostics = {
  events: () => [], clear() {}, record() {}, forWindow: () => inactive,
  async measure(_name, action) { return action(); },
};
const DiagnosticsContext = createContext<Diagnostics>(inactive);

export interface DiagnosticsProviderProps extends TailwindProps {
  value: Diagnostics;
  children?: JSX.Element;
}

/** Attach once at the application root. The binding crosses managed window bridges. */
export function DiagnosticsProvider(source: DiagnosticsProviderProps) {
  const props = useProviderStyles("DiagnosticsProvider", source);
  const diagnostics = props.value;
  effect(() => {
    const phase = lifecycle();
    untracked(() => diagnostics.record("app." + phase));
  });
  return DiagnosticsContext.Provider({ value: diagnostics, get children() { return styledChildren(props); } });
}

export function useDiagnostics() {
  const diagnostics = DiagnosticsContext();
  const window = useWindowContext();
  return window ? diagnostics.forWindow(window.id) : diagnostics;
}
