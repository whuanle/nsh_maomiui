import { cleanup, Notifications, platform, type NotificationPermission, type NotificationsModule } from "nsh";
import { currentWindow, focusedWindow, isAvailable, type WindowRef } from "nsh/desktop";

export interface DesktopPreferences {
  enabled?: boolean;
  doNotDisturb?: boolean;
  /** Local minutes since midnight. End is exclusive. Equal values disable the schedule. */
  quietHours?: { start: number; end: number };
  silent?: boolean;
  /** Replace both the title and body with this generic title. */
  privateTitle?: string;
  /** Opt in to a non-critical window attention request for background notifications. */
  attention?: boolean;
  /** Seconds until removal from the system center. Zero uses system defaults. */
  duration?: number;
}

export interface DesktopNotification {
  id: string;
  title: string;
  body?: string;
  silent?: boolean;
  duration?: number;
  /** Also submit while this app has focus, e.g. for a user-initiated test. */
  foreground?: boolean;
}

type Suppressed = "disabled" | "quiet" | "cancelled";
export type DesktopResult = Suppressed | Exclude<NotificationPermission, "granted">
  | "foreground" | "invalid" | "submitted" | "failed";

type Host = Pick<NotificationsModule, "permission" | "requestPermission" | "show" | "close"> & {
  focused(): boolean;
  attention(): void;
};

export function inQuietHours({ start, end }: NonNullable<DesktopPreferences["quietHours"]>, minutes: number) {
  return start <= end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
}

export function createDesktopNotifications(read: () => DesktopPreferences, host: Host | null) {
  const timers = new Map<string, number>();
  const pending = new Map<string, Promise<unknown>>();
  let disposed = false;

  function suppression(settings: DesktopPreferences): Suppressed | undefined {
    if (disposed) return "cancelled";
    if (settings.enabled === false) return "disabled";
    if (settings.doNotDisturb) return "quiet";
    if (settings.quietHours) {
      const now = new Date();
      if (inQuietHours(settings.quietHours, now.getHours() * 60 + now.getMinutes())) return "quiet";
    }
  }

  async function requestPermission(): Promise<NotificationPermission | Suppressed> {
    const blocked = suppression(read());
    if (blocked) return blocked;
    if (!host) return "unavailable";
    try {
      return await host.requestPermission();
    } catch {
      return "unavailable";
    }
  }

  // Serialize only operations on the same native ID, including timed removals.
  async function enqueue<T>(id: string, operation: () => Promise<T>): Promise<T> {
    const task = Promise.resolve(pending.get(id)).then(operation, operation);
    pending.set(id, task);
    try {
      return await task;
    } finally {
      if (pending.get(id) === task) pending.delete(id);
    }
  }

  function cancelTimer(id: string) {
    clearTimeout(timers.get(id));
    timers.delete(id);
  }

  async function remove(id: string) {
    if (!host) return false;
    try {
      await host.close(id);
      cancelTimer(id);
      return true;
    } catch {
      return false;
    }
  }

  function close(id: string) {
    return enqueue(id, async () => !disposed && remove(id));
  }

  function expire(id: string, seconds: number) {
    cancelTimer(id);
    if (!seconds) return;
    const timer = setTimeout(() => {
      void enqueue(id, async () => {
        if (timers.get(id) !== timer) return;
        timers.delete(id);
        await remove(id);
      });
    }, seconds * 1000);
    timers.set(id, timer);
  }

  async function deliver(message: DesktopNotification): Promise<DesktopResult> {
    const blocked = suppression(read());
    if (blocked) return blocked;
    if (!host) return "unavailable";
    if (!message.foreground && host.focused()) return "foreground";
    let permission: NotificationPermission;
    try {
      permission = await host.permission();
    } catch {
      return "unavailable";
    }
    if (permission !== "granted") return permission;
    const settings = read();
    const changed = suppression(settings);
    if (changed) return changed;
    if (!message.foreground && host.focused()) return "foreground";
    const { id } = message;
    const title = (settings.privateTitle ?? message.title).trim();
    const duration = message.duration ?? settings.duration ?? 0;
    if (!id.trim() || !title || !Number.isFinite(duration) || duration < 0 || duration * 1000 > 2147483647) {
      return "invalid";
    }
    const body = settings.privateTitle === undefined ? message.body?.trim() : undefined;
    try {
      const accepted = await host.show({
        id, title, ...(body ? { body } : {}), silent: !!(settings.silent || message.silent),
      });
      if (!accepted) return "failed";
    } catch {
      return "failed";
    }
    const current = read();
    const stopped = suppression(current);
    if (stopped) {
      await remove(id);
      return stopped;
    }
    expire(id, duration);
    if (current.attention && !host.focused()) {
      // Attention is optional and independent of an already accepted notification.
      try { host.attention(); } catch { /* The target window may have closed. */ }
    }
    return "submitted";
  }

  return {
    requestPermission,
    show(message: DesktopNotification) {
      const snapshot = { ...message };
      return enqueue(snapshot.id, () => deliver(snapshot));
    },
    close,
    dispose() {
      disposed = true;
      for (const id of timers.keys()) {
        cancelTimer(id);
        void remove(id);
      }
    },
  };
}

export type DesktopNotifications = Omit<ReturnType<typeof createDesktopNotifications>, "dispose">;

/** Create once in the application owner. Permission prompts require an explicit user action. */
export function useDesktopNotifications(options: {
  preferences?: () => DesktopPreferences;
  target?: () => WindowRef | null;
  onPress?: (id: string) => void;
} = {}): DesktopNotifications {
  const supported = isAvailable && platform.idiom !== "terminal" && platform.name === platform.os
    && (platform.os === "windows" || platform.os === "macos" || platform.os === "linux");
  const owner = supported && !options.target ? currentWindow() : null;
  const service = createDesktopNotifications(options.preferences ?? (() => ({})), supported ? {
    permission: () => Notifications.permission(),
    requestPermission: () => Notifications.requestPermission(),
    show: input => Notifications.show(input),
    close: id => Notifications.close(id),
    focused: () => focusedWindow() !== null,
    attention: () => (options.target?.() ?? owner)?.requestAttention({ critical: false }),
  } : null);
  if (supported && options.onPress) {
    try {
      cleanup(Notifications.on("press", ({ id }) => options.onPress?.(id)));
    } catch {
      // Sandboxed hosts can deny the notifications capability at registration.
    }
  }
  cleanup(service.dispose);
  return service;
}
