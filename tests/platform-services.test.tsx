import { expect, open, test } from "nsh/test";
import { createPlatformServices, platformServices } from "../src/framework/platform-services";

test("permission checks never prompt and a late probe cannot overwrite an explicit request", async () => {
  let requests = 0;
  let resolve!: (permission: "denied") => void;
  const services = createPlatformServices({
    camera: {
      permission: () => new Promise(done => { resolve = done; }),
      async requestPermission() { requests++; return "granted"; },
      async capture() { return null; },
    },
  });
  const camera = services.capability("camera");
  expect(camera).toBe(services.capability("camera"));
  expect(camera.status()).toBe("unknown");
  const pending = camera.check();
  expect(requests).toBe(0);
  const first = camera.requestPermission();
  expect(camera.requestPermission()).toBe(first);
  expect(camera.check()).toBe(first);
  expect(await first).toBe("available");
  resolve("denied");
  await pending;
  expect(camera.available()).toBe(true);
  expect(requests).toBe(1);
});

test("a superseded notification probe waits for a pending permission decision before delivery", async () => {
  let initial = true;
  let finishProbe!: (result: "granted") => void;
  let finishRequest!: (result: "denied") => void;
  let shown = 0;
  const services = createPlatformServices({
    notifications: {
      permission() {
        if (initial) {
          initial = false;
          return Promise.resolve("granted");
        }
        return new Promise(resolve => { finishProbe = resolve; });
      },
      requestPermission: () => new Promise(resolve => { finishRequest = resolve; }),
      async show() { shown++; return true; },
      async close() {},
    },
  });
  const feature = services.capability("notifications");
  expect(await feature.check()).toBe("available");
  const delivery = services.notifications.show({ id: "order", title: "Order" });
  const decision = feature.requestPermission();
  finishProbe("granted");
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(shown).toBe(0);
  finishRequest("denied");
  expect(await decision).toBe("denied");
  expect(await delivery).toEqual({ ok: false, reason: "denied" });
  expect(shown).toBe(0);
});

test("a missing permission prevents the operation without requesting access implicitly", async () => {
  let granted = false;
  let captures = 0;
  const services = createPlatformServices({
    camera: {
      async permission() { return granted ? "granted" : "denied"; },
      async requestPermission() { granted = true; return "granted"; },
      async capture() { captures++; return null; },
    },
  });
  expect(await services.capture()).toEqual({ ok: false, reason: "denied" });
  expect(captures).toBe(0);
  await services.capability("camera").requestPermission();
  expect(await services.capture()).toEqual({ ok: false, reason: "cancelled" });
  expect(captures).toBe(1);
});

test("optional adapters, cancellation, permission denial and I/O errors stay distinguishable", async () => {
  expect(platformServices.capability("camera").status()).toBe("unsupported");
  expect(await platformServices.share({ text: "test" })).toEqual({ ok: false, reason: "unsupported" });
  expect(await platformServices.secureStorage.get("token")).toEqual({ ok: false, reason: "unsupported" });
  const services = createPlatformServices({
    share: async content => !!content.url,
    picker: { async pickFiles() { return []; }, async pickImages() { throw { name: "AbortError" }; } },
    launcher: async () => { throw { code: "ERR_ACCESS_DENIED" }; },
    updates: async () => { throw { code: "EIO" }; },
  });
  expect(await services.share({ text: "text" })).toEqual({ ok: false, reason: "cancelled" });
  expect(await services.share({ url: "https://example.org" })).toEqual({ ok: true, value: true });
  expect(await services.picker.files()).toEqual({ ok: false, reason: "cancelled" });
  expect(await services.picker.images()).toEqual({ ok: false, reason: "cancelled" });
  const blocked = await services.openUrl("mailto:support@example.org");
  expect(!blocked.ok && blocked.reason).toBe("denied");
  const update = await services.checkForUpdate();
  expect(!update.ok && update.reason).toBe("failed");
});

test("a shortcut cannot replace another owner during registration and can be reused after release", async () => {
  const released: string[] = [];
  let accepted = false;
  const globalShortcut = {
    async register() { return accepted; },
    unregister(key: string) { released.push(key); },
  };
  const left = createPlatformServices({ globalShortcut });
  const right = createPlatformServices({ globalShortcut });
  const register = () => left.registerShortcut("Mod+Shift+P", () => {});
  expect(await register()).toEqual({ ok: false, reason: "unavailable" });
  accepted = true;
  const pending = register();
  expect(await right.registerShortcut(" mod+shift+p ", () => {})).toEqual({ ok: false, reason: "unavailable" });
  const result = await pending;
  if (!result.ok) throw new Error("Expected registration");
  result.value();
  result.value();
  expect(released).toEqual(["mod+shift+p"]);
  const again = await register();
  expect(again.ok).toBe(true);
  if (again.ok) again.value();
});

test("the platform hook refreshes on activation and follows the OS network and file picker", async () => {
  const app = await open("./platform-services.fixture.tsx", { platform: "windows" });
  await app.waitFor("Camera: prompt");
  await app.press("Request");
  await app.waitFor("Camera: available");
  await app.press("Revoke outside");
  try { await app.setLifecycle("background"); }
  catch (error) {
    if (error instanceof Error && error.message.includes("headless only")) return;
    throw error;
  }
  await app.setLifecycle("active");
  await app.waitFor("Camera: denied");
  await app.setNetworkState({ kind: "none" });
  await app.waitFor("Network: none");
  await app.setNetworkState({ kind: "wifi" });
  await app.waitFor("Network: wifi");
  app.onPick(() => null);
  await app.press("Pick");
  await app.waitFor("cancelled");
  app.onPick(() => [{ name: "monthly.csv", data: new Uint8Array([65]) }]);
  await app.press("Pick");
  await app.waitFor("monthly.csv");
});
