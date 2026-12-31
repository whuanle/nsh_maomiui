import { cleanup, context, type JSX } from "nsh";
import { Window, type WindowOptions } from "nsh/desktop";
import { ThemeProvider, type KitScope } from "../ui/design/theme";
import { Dialog } from "../ui/composites/composites";
import { useProviderStyles } from "../ui/design/component-styles";
import { ContextBridge } from "../ui/design/context";
import { captureContext, type ContextSnapshot } from "../foundation/scope";
import { StyledContent, type TailwindProps } from "../ui/design/tailwind";
import { WindowRegistrationContext, useWindowContext } from "./window-context";
import { WindowContent } from "./window-content";
import { supportsNativeWindow } from "../platform/window-info";
import { windowHost } from "../platform/windows";
import { useStateStorage, type StateStorage } from "../platform/storage";
import {
  createWindowRegistry, type ManagedWindow, type ManagedWindowInfo, type WindowResult, type WindowSession,
} from "../runtime/windows";

export type { ManagedWindow, ManagedWindowInfo, WindowResult, WindowSession } from "../runtime/windows";
export { UnsupportedWindowError } from "../runtime/windows";

type Presentation = Omit<WindowOptions, "id" | "parent" | "closeOnPress" | "closeOnBlur" | "closeOnEscape">;
export interface ManagedWindowOptions extends Presentation {
  /** Per-opening override. Restored windows use their registered definition. */
  kitScope?: KitScope;
  id?: string;
  group?: string;
  /** Require a standalone host for this opening and any restored session. */
  requireNative?: boolean;
  /** A dialog defaults to the window where useWindowManager ran. */
  parent?: string | null;
}

interface WindowPresentation<P, R> {
  readonly params: P;
  readonly canPopOut: boolean;
  /** Open or focus a top-level desktop window. Single-surface platforms return null. */
  popOut(): ManagedWindow<P, R> | null;
}

export interface WindowPreviewContext<P, R> extends WindowPresentation<P, R> {
  readonly detached: boolean;
}

export interface WindowRenderContext<P, R> extends ManagedWindow<P, R>, WindowPresentation<P, R> {
  readonly mode: "embedded" | "native" | "dialog";
}

export interface WindowDefinition<P, R> {
  name: string;
  multiple?: boolean;
  group?: string;
  /** Throw UnsupportedWindowError on hosts that only support in-page dialogs. */
  requireNative?: boolean;
  options?: Presentation;
  kitScope?: KitScope;
  /** Opt into session restore for nonmodal windows. Validate the saved JSON before opening. */
  restore?: (params: unknown) => params is P;
  preview?(window: WindowPreviewContext<P, R>): JSX.Element;
  render(window: WindowRenderContext<P, R>): JSX.Element;
}

export function defineWindow<P = void, R = void>(definition: WindowDefinition<P, R>) {
  return definition;
}

type Handle = ManagedWindow<unknown, unknown>;

interface Scene {
  handle: Handle;
  options: WindowOptions;
  source?: ContextSnapshot;
  kitScope?: KitScope;
  render(): JSX.Element;
}

interface Host {
  embedded: ReturnType<typeof createWindowRegistry>;
  scenes(): readonly Scene[];
  mount(): () => void;
  bind(snapshot: ContextSnapshot, parent?: string): WindowManager;
  registerScope(id: string, parentId: string | null): () => void;
  requestScopeClose(id: string, commit: () => void): Promise<boolean>;
  hostClosed(handle: Handle): void;
}

const hosts = new WeakMap<WindowManager, Host>();
const ManagerContext = context<WindowManager | null>(null);

export interface WindowManager {
  register<P, R>(definition: WindowDefinition<P, R>): void;
  open<P, R>(definition: WindowDefinition<P, R>, params: NoInfer<P>, options?: ManagedWindowOptions): ManagedWindow<P, R>;
  openDialog<P, R>(definition: WindowDefinition<P, R>, params: NoInfer<P>, options?: ManagedWindowOptions): Promise<WindowResult<R>>;
  readonly windows: () => readonly ManagedWindowInfo[];
  focus(id: string): boolean;
  close(id: string): Promise<boolean>;
  closeAll(group?: string): Promise<boolean>;
  send(id: string, message: unknown): boolean;
  snapshot(): WindowSession;
  restore(session: unknown): number;
  saveSession(key: string): Promise<void>;
  restoreSession(key: string): Promise<number>;
}

/** Capture the storage adapter once, while the application owner is available. */
export function createWindowManager(options: { storage?: StateStorage } = {}): WindowManager {
  const storage = options.storage ?? useStateStorage();
  // Inline handles use the same guard/result protocol, without scenes or session records.
  const embedded = createWindowRegistry({ storage });
  const registry = createWindowRegistry({
    ...windowHost, native: supportsNativeWindow, storage,
    reserved: embedded.has,
  });
  const scenes = new WeakMap<Handle, Scene>();
  const definitions = new Map<string, { token: object; restore(handle: Handle): void }>();
  let mounted = false;

  function prepare<P, R>(
    definition: WindowDefinition<P, R>, handle: ManagedWindow<P, R>, presentation?: Presentation, source?: ContextSnapshot, kitScope = definition.kitScope,
  ) {
    scenes.set(handle, {
      handle, source, kitScope,
      options: {
        restoreBounds: !!definition.restore, ...definition.options, ...presentation,
        id: handle.id, parent: handle.parentId ?? undefined, modal: handle.modal,
        closeOnPress: false, closeOnEscape: false, closeOnBlur: false,
      },
      render: () => definition.render({
        ...handle, mode: supportsNativeWindow ? "native" : "dialog", canPopOut: false, popOut: () => null,
      }),
    });
    // Callers may keep a completed handle longer than its source page.
    void handle.result.then(() => scenes.delete(handle));
  }

  function register<P, R>(definition: WindowDefinition<P, R>) {
    const { name, multiple, group, restore, requireNative } = definition;
    const known = definitions.get(name);
    if (known?.token === definition) return;
    registry.register({ name, multiple, group, restore, requireNative, modal: definition.options?.modal });
    embedded.register({ name, multiple: true, group });
    definitions.set(name, {
      token: definition,
      // The registry checked the name and the definition's parameter schema.
      restore: handle => prepare(definition, handle as ManagedWindow<P, R>),
    });
  }

  function open<P, R>(
    definition: WindowDefinition<P, R>, params: P, options: ManagedWindowOptions = {}, source?: ContextSnapshot,
  ) {
    register(definition);
    const { id, parent, group, requireNative, kitScope, ...presentation } = options;
    return registry.open<P, R>(definition.name, params, { id, parent, group, requireNative, modal: options.modal },
      handle => prepare(definition, handle, presentation, source, kitScope));
  }

  const restoreScene = (handle: Handle) => definitions.get(handle.name)!.restore(handle);
  function bind(source?: ContextSnapshot, parent?: string): WindowManager {
    const manager: WindowManager = {
      register, focus: registry.focus, windows: registry.windows, closeAll: registry.closeAll,
      close: id => embedded.has(id) ? embedded.close(id) : registry.close(id),
      send: (id, message) => registry.send(id, message) || embedded.send(id, message),
      snapshot: registry.snapshot, saveSession: registry.saveSession,
      restore: session => registry.restore(session, restoreScene),
      restoreSession: key => registry.restoreSession(key, restoreScene),
      open: (definition, params, options) => open(definition, params, options, source),
      openDialog(definition, params, options) {
        return open(definition, params, { parent, ...options, kind: "dialog", modal: true }, source).result;
      },
    };
    hosts.set(manager, host);
    return manager;
  }

  const host: Host = {
    embedded, bind, registerScope: registry.registerScope, requestScopeClose: registry.requestScopeClose, hostClosed: registry.hostClosed,
    scenes: () => registry.handles().map(handle => scenes.get(handle)!),
    mount() {
      if (mounted) throw new Error("WindowManager already has a provider");
      mounted = true;
      registry.mount();
      embedded.mount();
      return () => {
        mounted = false;
        registry.dispose();
        embedded.dispose();
      };
    },
  };
  return bind();
}

/** Captures the caller's data, locale, theme and route, not its native window or feedback queues. */
export function useWindowManager(): WindowManager {
  const manager = ManagerContext();
  if (!manager) throw new Error("useWindowManager requires WindowManagerProvider");
  const owner = useWindowContext();
  return hosts.get(manager)!.bind(captureContext(), owner?.hostId);
}

/** Internal to WindowHost. Embedded entries never participate in native window ownership. */
export function embeddedWindows(manager: WindowManager) {
  return hosts.get(manager)!.embedded;
}

export interface WindowManagerProviderProps extends TailwindProps {
  manager?: WindowManager;
  children?: JSX.Element;
}

export function WindowKitScope(props: { scope?: KitScope; children?: JSX.Element }) {
  if (!props.scope) return props.children;
  return <ThemeProvider kits={props.scope.kits} inheritKits={props.scope.inheritKits}
    excludeKits={props.scope.excludeKits}>{props.children}</ThemeProvider>;
}

function WindowScene(props: { scene: Scene; host: Host; root: ContextSnapshot }) {
  const { scene, host } = props;
  const { handle, options } = scene;
  const content = () => (
    <WindowContent id={handle.id} parent={handle.parentId ?? undefined} kind={options.kind}>
      {scene.render()}
    </WindowContent>
  );
  const requestClose = () => { void handle.close(); };
  return (
    <ContextBridge snapshot={scene.source ?? props.root}>
      <WindowKitScope scope={scene.kitScope}>
      {supportsNativeWindow ? (
        <Window {...options} onClosePress={requestClose}
          onOpenChange={event => { if (!event.open) host.hostClosed(handle); }}>
          {content()}
        </Window>
      ) : (
        <Dialog open title={options.title ?? handle.name} onCancel={requestClose}>
          {content()}
        </Dialog>
      )}
      </WindowKitScope>
    </ContextBridge>
  );
}

function WindowScenes(props: { host: Host; root: ContextSnapshot }) {
  return (
    <Each of={props.host.scenes()} key={(scene: Scene) => scene}>
      {scene => <WindowScene scene={scene()} host={props.host} root={props.root} />}
    </Each>
  );
}

/** Mount outside the application's windows so detached scenes outlive their source pages. */
export function WindowManagerProvider(source: WindowManagerProviderProps) {
  const props = useProviderStyles("WindowManagerProvider", source);
  const manager = props.manager ?? createWindowManager();
  const host = hosts.get(manager)!;
  const root = captureContext();
  cleanup(host.mount());
  return (
    <ManagerContext.Provider value={manager}>
      <WindowRegistrationContext.Provider value={host}>
        <StyledContent source={props}>{props.children}</StyledContent>
        <WindowScenes host={host} root={root} />
      </WindowRegistrationContext.Provider>
    </ManagerContext.Provider>
  );
}
