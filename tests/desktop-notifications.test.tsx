import { expect, test } from "nsh/test";
import type { NotificationPermission, ShowNotificationOptions } from "nsh";
import { createDesktopNotifications, inQuietHours, type DesktopPreferences } from "../src/framework/desktop-notifications";

const message = { id: "orders", title: "Order updated", body: "Order 42" };

function setup() {
  const shown: ShowNotificationOptions[] = [];
  const closed: string[] = [];
  const preferences: DesktopPreferences = {};
  const state = { permission: "granted" as NotificationPermission, focused: false, attention: 0, asks: 0, checks: 0 };
  const host = {
    async permission() { state.checks++; return state.permission; },
    async requestPermission() { state.asks++; return state.permission; },
    async show(input: ShowNotificationOptions) { shown.push(input); return true; },
    async close(id: string) { closed.push(id); },
    focused: () => state.focused,
    attention: () => { state.attention++; },
  };
  const desktop = createDesktopNotifications(() => preferences, host);
  return { desktop, preferences, state, host, shown, closed };
}

test("quiet hours use local minutes, including midnight and an exclusive end", () => {
  const night = { start: 1320, end: 480 };
  expect([1319, 1320, 0, 479, 480].map(time => inQuietHours(night, time))).toEqual([false, true, true, true, false]);
  expect(inQuietHours({ start: 60, end: 120 }, 90)).toBe(true);
  expect(inQuietHours({ start: 60, end: 60 }, 90)).toBe(false);
});

test("disabled, quiet and foreground messages make no native calls or permission prompts", async () => {
  const { desktop, preferences, state, shown } = setup();
  preferences.enabled = false;
  expect(await desktop.show(message)).toBe("disabled");
  preferences.enabled = true;
  preferences.doNotDisturb = true;
  expect(await desktop.show({ ...message, foreground: true })).toBe("quiet");
  expect(await desktop.requestPermission()).toBe("quiet");
  preferences.doNotDisturb = false;
  state.focused = true;
  expect(await desktop.show(message)).toBe("foreground");
  expect(state.checks + state.asks + state.attention + shown.length).toBe(0);
});

test("only explicit permission requests prompt, and native errors do not trigger attention", async () => {
  const { desktop, preferences, state, host, shown } = setup();
  preferences.attention = true;
  for (const permission of ["default", "denied", "unavailable"] as const) {
    state.permission = permission;
    expect(await desktop.show(message)).toBe(permission);
  }
  expect(state.asks).toBe(0);
  expect(shown.length).toBe(0);
  state.permission = "granted";
  expect(await desktop.requestPermission()).toBe("granted");
  expect(state.asks).toBe(1);
  host.show = async () => false;
  expect(await desktop.show(message)).toBe("failed");
  host.permission = async () => { throw new Error("capability denied"); };
  expect(await desktop.show(message)).toBe("unavailable");
  expect(state.attention).toBe(0);
});

test("privacy replaces both fields before sending and attention only runs in background", async () => {
  const { desktop, preferences, state, shown } = setup();
  preferences.privateTitle = "New message";
  preferences.silent = true;
  preferences.attention = true;
  expect(await desktop.show(message)).toBe("submitted");
  expect(shown).toEqual([{ id: "orders", title: "New message", silent: true }]);
  expect(state.attention).toBe(1);
  state.focused = true;
  preferences.privateTitle = undefined;
  expect(await desktop.show({ ...message, foreground: true })).toBe("submitted");
  expect(shown[1]).toEqual({ ...message, silent: true });
  expect(state.attention).toBe(1);
});

test("recheck policy after asynchronous permission and invalidate pending work on disposal", async () => {
  const { desktop, preferences, host, shown } = setup();
  host.permission = async () => { preferences.doNotDisturb = true; return "granted"; };
  expect(await desktop.show(message)).toBe("quiet");
  preferences.doNotDisturb = false;
  host.permission = async () => { desktop.dispose(); return "granted"; };
  expect(await desktop.show(message)).toBe("cancelled");
  expect(shown.length).toBe(0);
});

test("same ID replacement cancels the previous expiry and explicit close removes the current entry", async () => {
  const { desktop, closed } = setup();
  expect(await desktop.show({ ...message, duration: 0.04 })).toBe("submitted");
  expect(await desktop.show({ ...message, duration: 0 })).toBe("submitted");
  await new Promise(resolve => setTimeout(resolve, 90));
  expect(closed.length).toBe(0);
  expect(await desktop.close(message.id)).toBe(true);
  expect(closed).toEqual(["orders"]);
  expect(await desktop.show({ ...message, duration: 0.04 })).toBe("submitted");
  await new Promise(resolve => setTimeout(resolve, 90));
  expect(closed).toEqual(["orders", "orders"]);
});

test("an in-flight submission is withdrawn when quiet mode starts", async () => {
  const { desktop, preferences, host, closed, state } = setup();
  preferences.attention = true;
  host.show = async () => { preferences.doNotDisturb = true; return true; };
  expect(await desktop.show(message)).toBe("quiet");
  expect(closed).toEqual([message.id]);
  expect(state.attention).toBe(0);
});

test("invalid input and an unavailable desktop never submit a message", async () => {
  const { desktop, shown } = setup();
  expect(await desktop.show({ ...message, id: " " })).toBe("invalid");
  expect(await desktop.show({ ...message, title: "" })).toBe("invalid");
  expect(await desktop.show({ ...message, duration: -1 })).toBe("invalid");
  expect(shown.length).toBe(0);
  const unsupported = createDesktopNotifications(() => ({}), null);
  expect(await unsupported.requestPermission()).toBe("unavailable");
  expect(await unsupported.show(message)).toBe("unavailable");
});
