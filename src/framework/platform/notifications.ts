import { Notifications, platform, type NotificationPermission, type NotificationsModule, type ShowNotificationOptions } from "nsh";
import { currentWindow, focusedWindow, type WindowRef } from "nsh/desktop";
import type { Capability, CapabilityStatus } from "./services";
import { supportsNativeWindow } from "../window-info";

export type NotificationAdapter = Pick<NotificationsModule, "permission" | "requestPermission" | "show" | "close">
  & Partial<Pick<NotificationsModule, "on">> & {
    focused?(): boolean;
    attention?(): void;
  };

function permission(status: CapabilityStatus): NotificationPermission {
  if (status === "available") return "granted";
  if (status === "prompt") return "default";
  return status === "denied" ? "denied" : "unavailable";
}

export function desktopHost(
  adapter: NotificationAdapter | undefined, capability: Capability, target?: () => WindowRef | null,
) {
  const supported = supportsNativeWindow && ["windows", "macos", "linux"].includes(platform.os);
  if (!adapter && !supported) return null;
  const source = adapter ?? Notifications;
  const owner = !adapter && !target ? currentWindow() : null;
  return {
    permission: async () => permission(await capability.check()),
    requestPermission: async () => permission(await capability.requestPermission()),
    show: (input: ShowNotificationOptions) => source.show(input),
    close: (id: string) => source.close(id),
    focused: () => adapter ? adapter.focused?.() ?? false : focusedWindow() !== null,
    attention: () => {
      if (adapter) adapter.attention?.();
      else (target?.() ?? owner)?.requestAttention({ critical: false });
    },
    onPress(listener: (id: string) => void) {
      try {
        return source.on?.("press", ({ id }) => listener(id));
      } catch {
        // A sandbox may deny event registration independently of delivery.
        return undefined;
      }
    },
  };
}
