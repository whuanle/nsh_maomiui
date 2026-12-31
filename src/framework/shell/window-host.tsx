import { cleanup, signal, Text, untracked, View, type Bounds, type Size, type ViewProps } from "nsh";
import { EmbeddedViewport, supportsNativeWindow } from "../platform/window-info";
import { useWindowContext, WindowScope } from "./window-context";
import { WindowContent } from "./window-content";
import {
  embeddedWindows, useWindowManager, WindowKitScope, type ManagedWindow, type WindowDefinition,
  type WindowPreviewContext, type WindowResult,
} from "./window-manager";

export interface WindowHostProps<P, R> extends Pick<ViewProps, "style" | "class" | "classList" | "testID"> {
  window: WindowDefinition<P, R>;
  params: NoInfer<P>;
  /** Stable native id for this card across dashboard remounts. */
  id?: string;
  mode?: "preview" | "embedded";
  openOnPress?: boolean;
  /** Unmount the inline renderer while hidden, leaving a detached window alone. */
  active?: boolean;
  onResult?: (result: WindowResult<R>) => void;
}

let sequence = 0;

function EmbeddedContent<P, R>(props: {
  definition: WindowDefinition<P, R>;
  context: WindowPreviewContext<P, R>;
  id: string;
  size(): Size;
  finish(result: WindowResult<R>): void;
}) {
  const manager = useWindowManager();
  const registry = embeddedWindows(manager);
  const parent = useWindowContext()?.id;
  const { definition, context } = props;
  manager.register(definition);
  const handle = registry.open<P, R>(definition.name, context.params, { id: props.id });
  let mounted = true;
  cleanup(() => {
    mounted = false;
    registry.hostClosed(handle);
  });
  void handle.result.then(result => { if (mounted) props.finish(result); });
  const render = () => definition.render({
    ...handle, canPopOut: context.canPopOut, popOut: context.popOut, mode: "embedded", parentId: parent ?? null,
  });
  return (
    <WindowKitScope scope={definition.kitScope}>
    <WindowContent id={handle.id} parent={parent} kind={definition.options?.kind} size={props.size}>
      {render()}
    </WindowContent>
    </WindowKitScope>
  );
}

/** One keyed card owns its inline content. The application provider owns any pop-out. */
export function WindowHost<P, R>(props: WindowHostProps<P, R>) {
  const manager = useWindowManager();
  const parent = useWindowContext()?.id;
  const definition = props.window;
  const taken = untracked(manager.windows);
  let id: string;
  do { id = "@inline/" + ++sequence; } while (id === props.id || taken.some(item => item.id === id));
  const size = signal({ width: 0, height: 0 });
  const closed = signal(false);
  const nativeId = signal(props.id ?? (definition.multiple ? undefined : definition.name));
  const detached = () => supportsNativeWindow && !!nativeId() && manager.windows().some(item =>
    item.id === nativeId() && item.name === definition.name && !item.modal && item.parentId === null);
  let mounted = true;
  cleanup(() => { mounted = false; });

  function popOut(): ManagedWindow<P, R> | null {
    if (!mounted || !supportsNativeWindow || untracked(closed) || props.active === false) return null;
    const target = untracked(nativeId);
    const existing = untracked(manager.windows).find(item =>
      definition.multiple ? item.id === target : item.name === definition.name);
    if (existing && (existing.name !== definition.name || existing.modal || existing.parentId !== null)) return null;
    const handle = manager.open(definition, props.params, {
      id: target, parent: null, kind: "normal", modal: false, activate: true, requireNative: true,
    });
    nativeId.set(handle.id);
    return handle;
  }

  const context: WindowPreviewContext<P, R> = {
    get params() { return props.params; },
    get detached() { return detached(); },
    canPopOut: supportsNativeWindow, popOut,
  };
  const preview = () => props.mode === "preview" || detached();
  const clickable = () => supportsNativeWindow && props.active !== false && !closed() &&
    (detached() || (props.mode === "preview" && props.openOnPress));
  const renderPreview = () => {
    if (definition.preview) return definition.preview(context);
    if (props.mode === "preview") throw new Error("Missing preview for window: " + definition.name);
    return <Text>{definition.options?.title ?? definition.name}</Text>;
  };
  const finish = (result: WindowResult<R>) => {
    closed.set(true);
    props.onResult?.(result);
  };
  return (
    <View testID={props.testID} class={props.class} classList={props.classList} style={props.style}
      onLayout={({ bounds }: { bounds: Bounds }) => size.set(bounds.size)}
      role={clickable() ? "button" : undefined}
      onPress={clickable() ? () => { popOut(); } : undefined}>
      <If when={props.active !== false && !closed()}>
        <If when={preview()}>
          <EmbeddedViewport.Provider value={{ id, size }}>
            <WindowScope id={id} parent={parent}><WindowKitScope scope={definition.kitScope}>{renderPreview()}</WindowKitScope></WindowScope>
          </EmbeddedViewport.Provider>
        </If>
        <If when={!preview()}>
          <EmbeddedContent definition={definition} context={context} id={id} size={size} finish={finish} />
        </If>
      </If>
    </View>
  );
}
