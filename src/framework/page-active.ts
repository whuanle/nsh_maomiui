import { context } from "nsh";

// Activity belongs to this mounted tree. A detached window starts active
// even when the page that opened it is later moved to the route cache.
export const PageActiveContext = context<() => boolean>(() => true);

/** Read this accessor when dispatching work, including commands and timers. */
export function usePageActive() {
  return PageActiveContext();
}
