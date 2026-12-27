import {
  appInfo, Clipboard, colorScheme, effect, lifecycle, network, Notifications, openUrl, Picker,
  platform, signal, Storage, wakeCount, type ClipboardItem, type NotificationPermission,
  type PickFilesOptions, type PickImagesOptions, type ShowNotificationOptions,
} from "nsh";
import { Application, displays, GlobalShortcut } from "nsh/desktop";
import { AppSettings, Haptics, type HapticImpact, type HapticNotification } from "nsh/mobile";
import type { UpdateCheckOptions } from "nsh/updater";
import { supportsNativeWindow } from "./window-info";

export type CapabilityName =
  | "clipboard" | "storage" | "picker" | "launcher" | "network" | "notifications"
  | "display" | "haptics" | "appSettings" | "launchAtLogin" | "globalShortcut"
  | "updates" | "share" | "secureStorage" | "print" | "camera";

type Failure = "unsupported" | "denied" | "unavailable" | "failed";
export type CapabilityStatus = Failure | "unknown" | "available" | "prompt";
export type PlatformResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: Failure | "cancelled"; error?: unknown };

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
  clipboard?: typeof Clipboard;
  storage?: KeyValueStore;
  picker?: typeof Picker;
  notifications?: Pick<typeof Notifications, "permission" | "requestPermission" | "show" | "close">;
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

function failure(error: unknown): Failure {
  if ((error as { name?: string } | null)?.name === "NotAllowedError") return "denied";
  switch ((error as { code?: string } | null)?.code) {
    case "ERR_FEATURE_UNAVAILABLE_ON_PLATFORM": return "unsupported";
    case "ERR_ACCESS_DENIED": return "denied";
    case "ERR_FEATURE_UNAVAILABLE": return "unavailable";
    default: return "failed";
  }
}

async function invoke<T>(
  run: (() => T | Promise<T>) | undefined,
  rejected?: (value: T) => Failure | "cancelled" | undefined,
): Promise<PlatformResult<T>> {
  if (!run) return { ok: false, reason: "unsupported" };
  try {
    const value = await run();
    const reason = rejected?.(value);
    return reason ? { ok: false, reason } : { ok: true, value };
  } catch (error) {
    if ((error as { name?: string } | null)?.name === "AbortError") return { ok: false, reason: "cancelled" };
    return { ok: false, reason: failure(error), error };
  }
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
    if (current === revision) status.set(next);
    return status();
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
  const clipboard = adapters.clipboard ?? Clipboard;
  const picker = adapters.picker ?? Picker;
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
      clipboard, picker, launcher, network: true, storage: true, display: desktop,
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
    storage: storeService(adapters.storage ?? Storage),
    secureStorage: storeService(adapters.secureStorage),
    clipboard: {
      readText: () => invoke(() => clipboard.readText()),
      writeText: (text: string) => invoke(() => clipboard.writeText(text), state => state === "failed" ? "failed" : undefined),
      write: (item: ClipboardItem) => invoke(() => clipboard.write(item), state => state === "failed" ? "failed" : undefined),
      readFiles: () => invoke(() => clipboard.readFiles()),
      readImage: () => invoke(() => clipboard.readImage()),
      writeImage: (src: string) => invoke(() => clipboard.writeImage(src)),
    },
    picker: {
      files: (options?: PickFilesOptions) => invoke(() => picker.pickFiles(options), files => files.length ? undefined : "cancelled"),
      images: (options?: PickImagesOptions) => invoke(() => picker.pickImages(options), images => images.length ? undefined : "cancelled"),
    },
    notifications: {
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
export const platformServices = createPlatformServices();

/** Observe permission changes when returning from system settings. Only requestPermission can prompt. */
export function useCapability(name: CapabilityName, services = platformServices) {
  const feature = services.capability(name);
  let initial = true;
  effect(() => {
    if (lifecycle() === "active" || initial) void feature.check();
    initial = false;
  });
  return feature;
}
