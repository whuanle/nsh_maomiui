import { context, type JSX } from "nsh";
import { useProviderStyles } from "../ui/design/component-styles";
import { styledChildren, type TailwindProps } from "../ui/design/tailwind";

import { createUndoManager, type UndoManager } from "../runtime/undo";
export * from "../runtime/undo";

const History = context<UndoManager | null>(null);

export function UndoProvider(source: TailwindProps & { value?: UndoManager; children?: JSX.Element }) {
  const props = useProviderStyles("UndoProvider", source);
  return History.Provider({ value: props.value ?? createUndoManager(), get children() { return styledChildren(props); } });
}

export function useUndoManager() {
  const history = History();
  if (!history) throw new Error("useUndoManager requires an UndoProvider");
  return history;
}
