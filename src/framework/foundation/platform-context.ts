import { Storage, type StorageModule } from "nsh";
import type { PlatformServices } from "../platform/services";
import { createContext } from "../scope";

export type StateStorage = Pick<StorageModule, "getItem" | "setItem" | "removeItem">
  & Partial<Pick<StorageModule, "on">>;

// Keep bare controls independent of the full platform service factory.
export const PlatformContext = createContext<PlatformServices | undefined>(undefined);

export function useStateStorage(): StateStorage {
  return PlatformContext()?.storage.adapter ?? Storage;
}
