import { cleanup, effect, lifecycle } from "nsh";
import { useStateStorage } from "../foundation/platform-context";
import { createPersistentState as createState, type PersistenceOptions } from "../runtime/persistence";

export type { StateStorage, PersistentState, PersistenceOptions } from "../runtime/persistence";

export function createPersistentState<T>(key: string, initial: T, options: PersistenceOptions<T> = {}) {
  return createState(key, initial, { ...options, storage: options.storage ?? useStateStorage() });
}

/** Owned by the current component. Backgrounding and teardown bypass debounce. */
export function usePersistentState<T>(key: string, initial: T, options?: PersistenceOptions<T>) {
  const state = createPersistentState(key, initial, options);
  effect(() => {
    if (lifecycle() === "background") void state.flush();
  });
  cleanup(() => { void state.dispose(); });
  return state;
}
