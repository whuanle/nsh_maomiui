import { context, signal, type JSX } from "nsh";
import { useProviderStyles } from "./component-styles";
import { styledChildren, type TailwindProps } from "./tailwind";

export interface UndoAction {
  label: string;
  execute(): unknown;
  undo(): unknown;
  redo?(): unknown;
}

export interface UndoManager {
  execute(action: UndoAction): Promise<boolean>;
  undo(): Promise<boolean>;
  redo(): Promise<boolean>;
  busy(): boolean;
  canUndo(): boolean;
  canRedo(): boolean;
  undoLabel(): string | undefined;
  redoLabel(): string | undefined;
  clear(): boolean;
}

/** Each editor owns a bounded history. Only successful operations move the cursor. */
export function createUndoManager(options: { limit?: number } = {}): UndoManager {
  const limit = options.limit ?? 100;
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError("Undo limit must be a positive integer");
  const history: UndoAction[] = [];
  let cursor = 0;
  const busy = signal(false);
  // The cursor alone can stay unchanged when an edit evicts the oldest step.
  const undoLabel = signal<string>();
  const redoLabel = signal<string>();
  function move(index: number) {
    cursor = index;
    undoLabel.set(history[index - 1]?.label);
    redoLabel.set(history[index]?.label);
  }
  async function perform(run: () => unknown, commit: () => void) {
    if (busy()) return false;
    busy.set(true);
    try {
      const result = run();
      if (result && typeof (result as PromiseLike<unknown>).then === "function") await result;
      commit();
      return true;
    } finally {
      busy.set(false);
    }
  }
  return {
    busy, undoLabel, redoLabel,
    canUndo: () => !busy() && undoLabel() !== undefined,
    canRedo: () => !busy() && redoLabel() !== undefined,
    execute(action) {
      return perform(() => action.execute(), () => {
        history.splice(cursor, history.length, action);
        if (history.length > limit) history.shift();
        move(history.length);
      });
    },
    undo() {
      const step = history[cursor - 1];
      if (!step) return Promise.resolve(false);
      return perform(() => step.undo(), () => move(cursor - 1));
    },
    redo() {
      const step = history[cursor];
      if (!step) return Promise.resolve(false);
      return perform(() => step.redo ? step.redo() : step.execute(), () => move(cursor + 1));
    },
    clear() {
      if (busy()) return false;
      history.length = 0;
      move(0);
      return true;
    },
  };
}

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
