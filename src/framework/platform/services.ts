import {
  appInfo, colorScheme, network, Notifications, openUrl, platform, signal, Storage, wakeCount,
  type ClipboardModule, type NotificationPermission, type PickerModule, type ShowNotificationOptions,
} from "nsh";
import { Application, displays, GlobalShortcut } from "nsh/desktop";
import type { AlertDialogModule } from "nsh/base";
import { AppSettings, Haptics, type HapticImpact, type HapticNotification } from "nsh/mobile";
import type { UpdateCheckOptions } from "nsh/updater";
import type { StateStorage } from "../foundation/platform-context";
import { supportsNativeWindow } from "./window-info";
import { createClipboard, createPicker } from "./controls";
import { createSystemDialog } from "./system-dialog";
import type { NotificationAdapter } from "./notifications";
import { failure, invoke, type Failure, type PlatformResult } from "./result";

export type { PlatformResult } from "./result";

export type CapabilityName =
  | "clipboard" | "storage" | "picker" | "launcher" | "network" | "notifications" | "systemDialog"
  | "display" | "haptics" | "appSettings" | "launchAtLogin" | "globalShortcut"
  | "updates" | "share" | "secureStorage" | "print" | "camera";

export type CapabilityStatus = Failure | "unknown" | "available" | "prompt";
export interface Capability {
  status(): CapabilityStatus;
  available(): boolean;
  check(): Promise<CapabilityStatus>;
  requestPermission(): Promise<CapabilityStatus>;
}

type KeyValueStore = Pick<typeof Storage, "getItem" | "setItem" | "removeItem">;
type ShareContent = { title?: string; text?: string; url?: string; files?: readonly File[] };

/** Native extensions may provide operations missing from the current NSH runtime. */
export interface PlatformAdapters {
  clipboard?: ClipboardModule;
  storage?: StateStorage;
  picker?: PickerModule;
  systemDialog?: AlertDialogModule;
  notifications?: NotificationAdapter;
  launcher?: typeof openUrl;
  network?: typeof network;
  appSettings?: typeof AppSettings;
  haptics?: typeof Haptics;
  launchAtLogin?: Pick<typeof Application, "launchAtLogin" | "setLaunchAtLogin">;
  globalShortcut?: Pick<typeof GlobalShortcut, "register" | "unregister">;
  updates?: typeof import("nsh/updater").checkForUpdate;
  share?: (content: ShareContent) => Promise<boolean>;
  secureStorage?: KeyValueStore;
  print?: (file: File) => Promise<boolean>;
  camera?: {
    permission(): Promise<NotificationPermission>;
    requestPermission(): Promise<NotificationPermission>;
    capture(): Promise<File | null>;
  };
}

function storeService(adapter?: KeyValueStore) {
  return {
    get: (key: string) => invoke(adapter && (() => adapter.getItem(key))),
    set: (key: string, value: string) => invoke(adapter && (() => adapter.setItem(key, value))),
    remove: (key: string) => invoke(adapter && (() => adapter.removeItem(key))),
  };
}

function permissionStatus(value: NotificationPermission): CapabilityStatus {
  if (value === "default") return "prompt";
  if (value === "granted") return "available";
  return value;
}

function capability(initial: CapabilityStatus, probe?: (request: boolean) => Promise<CapabilityStatus>): Capability {
  const status = signal(initial);
  let revision = 0;
  let asking: Promise<CapabilityStatus> | undefined;
  let checking: Promise<CapabilityStatus> | undefined;
  async function refresh(request: boolean) {
    if (!probe) return initial;
    const current = ++revision;
    let next: CapabilityStatus;
    try { next = await probe(request); }
    catch (error) { next = failure(error); }
    // A pending prompt supersedes probes even for callers already awaiting them.
    if (current !== revision) return asking ?? status();
    status.set(next);
    return next;
  }
  return {
    status,
    available: () => status() === "available",
    check() {
      if (asking) return asking;
      if (checking) return checking;
      const pending = refresh(false).finally(() => {
        if (checking === pending) checking = undefined;
      });
      checking = pending;
      return checking;
    },
    requestPermission() {
      checking = undefined;
      asking ??= refresh(true).finally(() => { asking = undefined; });
      return asking;
    },
  };
}

const shortcuts = new WeakMap<object, Set<string>>();

export function createPlatformServices(adapters: PlatformAdapters = {}) {
  const mobile = (platform.os === "android" || platform.os === "ios") && platform.name === platform.os;
  const desktop = supportsNativeWindow;
  const development = appInfo().development;
  const storage = adapters.storage ?? Storage;
  const clipboard = createClipboard(adapters.clipboard);
  const picker = createPicker(adapters.picker);
  const systemDialog = createSystemDialog(adapters.systemDialog);
  const launcher = adapters.launcher ?? openUrl;
  const notifications = adapters.notifications ?? Notifications;
  const settings = adapters.appSettings ?? (mobile ? AppSettings : undefined);
  const haptics = adapters.haptics ?? (mobile ? Haptics : undefined);
  const login = adapters.launchAtLogin ?? (desktop && !development ? Application : undefined);
  const shortcut = adapters.globalShortcut ?? (desktop ? GlobalShortcut : undefined);
  const { share, print, camera } = adapters;
  const checkUpdate = adapters.updates ?? (platform.os === "web" || development ? undefined :
    async (options?: UpdateCheckOptions) => (await import("nsh/updater")).checkForUpdate(options));
  const capabilities = new Map<CapabilityName, Capability>();
  function makeCapability(name: CapabilityName): Capability {
    if (name === "notifications" || name === "camera") {
      const source = name === "camera" ? camera : notifications;
      if (!source) return capability("unsupported");
      return capability("unknown", async request => permissionStatus(await (
        request ? source.requestPermission() : source.permission()
      )));
    }
    if (name === "appSettings" && settings) {
      return capability("unknown", async () => await settings.available() ? "available" : "unavailable");
    }
    const supported = {
      clipboard, picker, systemDialog, launcher, network: true, storage: true, display: desktop,
      haptics, launchAtLogin: login, globalShortcut: shortcut, appSettings: settings,
      updates: checkUpdate, share, print, secureStorage: adapters.secureStorage,
    };
    return capability(supported[name] ? "available" : "unsupported");
  }

  function getCapability(name: CapabilityName) {
    let result = capabilities.get(name);
    if (!result) {
      result = makeCapability(name);
      capabilities.set(name, result);
    }
    return result;
  }

  async function withPermission<T>(
    name: "notifications" | "camera", action: () => Promise<PlatformResult<T>>,
  ): Promise<PlatformResult<T>> {
    const status = await getCapability(name).check();
    if (status === "available") return action();
    if (status === "prompt") return { ok: false, reason: "denied" };
    return { ok: false, reason: status === "unknown" ? "unavailable" : status };
  }

  async function capture(): Promise<PlatformResult<File>> {
    if (!camera) return { ok: false, reason: "unsupported" };
    return withPermission("camera", async () => {
      const result = await invoke(() => camera.capture());
      if (!result.ok) return result;
      if (result.value === null) return { ok: false, reason: "cancelled" };
      return { ok: true, value: result.value };
    });
  }

  async function registerShortcut(key: string, onPress: () => void): Promise<PlatformResult<() => void>> {
    if (!shortcut) return { ok: false, reason: "unsupported" };
    const binding = key.trim().toLowerCase();
    let registered = shortcuts.get(shortcut);
    if (!registered) {
      registered = new Set();
      shortcuts.set(shortcut, registered);
    }
    if (registered.has(binding)) return { ok: false, reason: "unavailable" };
    registered.add(binding);
    const accepted = await invoke(() => shortcut.register(binding, onPress), ok => ok ? undefined : "unavailable");
    if (!accepted.ok) {
      registered.delete(binding);
      return accepted;
    }
    let released = false;
    return {
      ok: true,
      value() {
        if (released) return;
        shortcut.unregister(binding);
        registered.delete(binding);
        released = true;
      },
    };
  }

  return {
    capability: getCapability,
    colorScheme, wakeCount, displays, network: adapters.network ?? network,
    storage: { adapter: storage, ...storeService(storage) },
    secureStorage: storeService(adapters.secureStorage),
    clipboard, picker, systemDialog,
    notifications: {
      adapter: adapters.notifications,
      show: (options: ShowNotificationOptions) => withPermission("notifications", () =>
        invoke(() => notifications.show(options), shown => shown ? undefined : "unavailable")),
      close: (id: string) => invoke(() => notifications.close(id)),
    },
    haptics: {
      impact: (style?: HapticImpact) => invoke(haptics && (() => haptics.impact(style))),
      selection: () => invoke(haptics && (() => haptics.selection())),
      notification: (kind?: HapticNotification) => invoke(haptics && (() => haptics.notification(kind))),
    },
    openUrl: (url: string) => invoke(() => launcher(url), result => result.opened ? undefined : "unavailable"),
    openSettings: () => invoke(settings && (() => settings.open()), result => result.opened ? undefined : "unavailable"),
    launchAtLogin: () => invoke(login && (() => login.launchAtLogin())),
    setLaunchAtLogin: (value: boolean) => invoke(login && (() => login.setLaunchAtLogin(value))),
    registerShortcut,
    checkForUpdate: (options?: UpdateCheckOptions) => invoke(checkUpdate && (() => checkUpdate(options))),
    share: (content: ShareContent) => invoke(share && (() => share(content)), sent => sent ? undefined : "cancelled"),
    print: (file: File) => invoke(print && (() => print(file)), sent => sent ? undefined : "cancelled"),
    capture,
  };
}

export type PlatformServices = ReturnType<typeof createPlatformServices>;
// Construction only creates adapters. Importing other controls needs no default service instance.
export const platformServices = /* @__PURE__ */ createPlatformServices();
