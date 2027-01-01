import { usePersistentState, type CommandAction, type PersistenceOptions } from "maomi-ui";

export type EditorToolbarItem = CommandAction | "separator" | "spacer";

/** Only preferences cross the storage boundary. Command instances always belong to a live editor. */
export interface EditorToolbarLayout {
  /** Omit to follow the default layout, including its separators. An empty array hides all actions. */
  readonly order?: readonly string[];
  /** A hint for icon renderers. Text-only controls always keep their accessible labels. */
  readonly showLabels?: boolean;
}

export type EditorToolbarLayoutOptions = Pick<PersistenceOptions<EditorToolbarLayout>, "storage" | "debounce" | "sync"> & {
  initial?: EditorToolbarLayout;
};

/** Validate an untrusted snapshot and pick only the supported fields, even when writing. */
export function parseEditorToolbarLayout(input: unknown): EditorToolbarLayout {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("Invalid toolbar layout");
  const { order, showLabels } = input as EditorToolbarLayout;
  if (showLabels !== undefined && typeof showLabels !== "boolean") throw new TypeError("Invalid toolbar label setting");
  if (order === undefined) return { showLabels: showLabels ?? false };
  if (!Array.isArray(order) || !order.every(id => typeof id === "string" && !!id.trim())) {
    throw new TypeError("Invalid toolbar command IDs");
  }
  return { order: [...new Set(order)], showLabels: showLabels ?? false };
}

/** Opt-in automatic persistence. A controlled EditorToolbar can instead use layout directly. */
export function useEditorToolbarLayout(key: string, options: EditorToolbarLayoutOptions = {}) {
  const { initial, storage, debounce, sync } = options;
  return usePersistentState<EditorToolbarLayout>(key, parseEditorToolbarLayout(initial ?? {}), {
    version: 1, storage, debounce, sync,
    select: parseEditorToolbarLayout, merge: parseEditorToolbarLayout,
  });
}

/** Resolve IDs against this document. A profile containing only obsolete IDs falls back to defaults. */
export function resolveEditorToolbarItems(
  items: readonly EditorToolbarItem[], layout?: EditorToolbarLayout, extraItems: readonly CommandAction[] = [],
): readonly EditorToolbarItem[] {
  const order = layout?.order;
  if (!order) return items;
  const actions = new Map<string, CommandAction>();
  for (const item of [...items, ...extraItems]) if (typeof item !== "string") actions.set(item.id, item);
  const visible: CommandAction[] = [];
  for (const id of order) {
    const action = actions.get(id);
    if (action) visible.push(action);
    actions.delete(id);
  }
  return order.length && !visible.length ? items : visible;
}
