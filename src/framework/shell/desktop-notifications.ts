import { cleanup } from "nsh";
import type { WindowRef } from "nsh/desktop";
import { desktopHost } from "../platform/notifications";
import { createDesktopNotifications, type DesktopNotifications, type DesktopPreferences } from "../runtime/desktop-notifications";
import { usePlatformServices } from "./platform-services";

/** Create once in the application owner. Permission prompts require an explicit user action. */
export function useDesktopNotifications(options: {
  preferences?: () => DesktopPreferences;
  target?: () => WindowRef | null;
  onPress?: (id: string) => void;
} = {}): DesktopNotifications {
  const services = usePlatformServices();
  const host = desktopHost(services.notifications.adapter, services.capability("notifications"), options.target);
  const service = createDesktopNotifications(options.preferences ?? (() => ({})), host);
  const unsubscribe = options.onPress && host?.onPress(id => options.onPress?.(id));
  if (unsubscribe) cleanup(unsubscribe);
  cleanup(service.dispose);
  return service;
}
