import { untracked } from "nsh";
import { Window } from "nsh/desktop";
import { supportsNativeWindow } from "./viewport";

export const windowHost = supportsNativeWindow ? {
  exists: (id: string) => untracked(() => !!Window.get(id)),
  focus: (id: string) => Window.get(id)?.focus(),
} : {};

export function closeHostWindow(id: string) {
  Window.get(id)?.close();
}
