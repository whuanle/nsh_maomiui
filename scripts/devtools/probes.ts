import { cleanup, context, type JSX, type ViewRef } from "nsh";
import { currentWindow } from "nsh/desktop";

export interface Origin {
  site: number;
  kind: string;
  owner: string;
  path: string;
  line: number;
}
interface Fields {
  testID?: string | null;
  accessibilityLabel?: string | null;
  role?: string | null;
  disabled?: boolean | null;
  selected?: boolean | null;
  style?: unknown;
}
export interface Branch extends Origin {
  uid: number;
  parent: Branch | null;
  label: string;
}
export interface Probe extends Branch {
  fields: Fields;
  ref: ViewRef;
}
export const probes = new Map<number, Probe>();
let serial = 0;
const branch = context<(Branch & { fields: Fields }) | null>(null);

export function MaomiTrace(props: { origin: Origin; label?: string; root?: boolean; children?: JSX.Element }) {
  const parent = branch();
  if (!props.root && !parent) return props.children;
  const value = { ...props.origin, uid: ++serial, parent, label: props.label ?? "", fields: {} };
  return branch.Provider({ value, get children() { return props.children; } });
}

// Observe the host's own evaluation. Never call application getters on a timer.
export function capture<T>(key: keyof Fields, value: T): T {
  const current = branch();
  if (current) Object.assign(current.fields, { [key]: value });
  return value;
}

export function inspect<R extends ViewRef = ViewRef>(forward?: (node: R) => void) {
  const source = branch();
  if (!source || currentWindow().id !== "main") return (node: R) => forward?.(node);
  const uid = source.uid;
  cleanup(() => probes.delete(uid));
  return (node: R) => {
    forward?.(node);
    if (node) probes.set(uid, { ...source, uid, ref: node });
    else probes.delete(uid);
  };
}
