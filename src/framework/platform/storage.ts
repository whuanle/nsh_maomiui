import { Storage } from "nsh";
import { PlatformContext, type StateStorage } from "../foundation/platform-context";

export type { StateStorage } from "../foundation/platform-context";

export function useStateStorage(): StateStorage {
  return PlatformContext()?.storage.adapter ?? Storage;
}
