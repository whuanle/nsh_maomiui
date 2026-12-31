import { expect, open, test } from "nsh/test";
import * as ui from "maomi-ui";
import * as platform from "maomi-ui/platform";
import * as experimental from "maomi-ui/experimental";
import { ApplicationProvider, createApplication, defineModule, usePlatformServices } from "maomi-ui/app";
import { createRuntime, createRouter, createServiceToken, createWindowRegistry, UnsupportedWindowError } from "maomi-ui/runtime";

const desktop = { platform: "windows", width: 820, height: 560 } as const;

test("application and runtime entries share their identities with the compatibility API", () => {
  expect(ApplicationProvider).toBe(ui.ApplicationProvider);
  expect(createApplication).toBe(ui.createApplication);
  expect(defineModule).toBe(ui.defineModule);
  expect(createRouter).toBe(ui.createRouter);
  expect(createServiceToken).toBe(ui.createServiceToken);
  expect(usePlatformServices).toBe(platform.usePlatformServices);
  expect(UnsupportedWindowError).toBe(platform.UnsupportedWindowError);
  const windows = createWindowRegistry({
    storage: { async getItem() { return null; }, async setItem() {} },
  });
  windows.register({ name: "workspace", requireNative: true });
  expect(() => windows.open("workspace", null)).toThrow(UnsupportedWindowError);
  windows.dispose();
  const events: string[] = [];
  const runtime = createRuntime({
    initial: "/",
    modules: [{
      name: "orders", routes: { list: "/", detail: "/orders/:id" },
      setup: () => () => events.push("stopped"),
    }],
  });
  expect(runtime.router.push("/orders/42")).toBe(true);
  expect(runtime.router.current().params.id).toBe("42");
  runtime.dispose();
  runtime.dispose();
  expect(events).toEqual(["stopped"]);
});

test("the main package combines independently typed page modules", () => {
  const orders = { detail: "/orders/:id" };
  const orderPages: ui.RoutePages<keyof typeof orders> = {
    detail: route => <ui.Text>{route.params.id}</ui.Text>,
  };
  const routes = { ...orders, home: "/" };
  const pages: ui.RoutePages<keyof typeof routes> = {
    ...orderPages, home: () => <ui.Text>Home</ui.Text>,
  };
  const router = ui.createRouter({ routes, initial: "/" });
  expect(router.push("/orders/42")).toBe(true);
  expect(pages[router.current().name]).toBe(orderPages.detail);
  expect(typeof ui.RouterView).toBe("function");
  expect(typeof ui.useRouter).toBe("function");
});

test("specialized exports are available only from their subpaths", () => {
  expect(typeof ui.FileUpload).toBe("function");
  for (const [name, component] of Object.entries({ WindowAdapter: platform.WindowAdapter, ColorPicker: experimental.ColorPicker })) {
    expect(typeof component).toBe("function");
    expect(name in ui).toBe(false);
  }
  for (const name of [
    "WebView", "Terminal", "Video", "Shader", "ScreenEffect", "shadersAvailable",
    "RichEditor", "createRichEditor", "EmojiPicker", "Editor", "DiffView", "TextView", "Plot",
    "GlassSurface", "GlassDock", "MotionGroup", "MotionSwitch",
    "DesignProvider", "ToolLauncher", "LikeButton", "FavoriteButton", "CopyButton", "Loader", "ProgressRing", "TypingIndicator",
    "canMountWebView", "canMountTerminal", "canMountVideo", "canMountShader",
  ]) {
    expect(name in ui).toBe(false);
    expect(name in platform).toBe(false);
    expect(name in experimental).toBe(false);
  }
});

test("minimal entry renders a reactive button", async () => {
  const app = await open("./Minimal.tsx", desktop);
  expect(app.layout("id:counter")?.height).toBe(48);
  expect(app.viewStyle("id:counter")?.backgroundColor).toBe("#007affff");
  await app.press("label:点击 0");
  await app.waitFor("label:点击 1");
});

test("initial focus sends Enter to operator validation without a pointer", async () => {
  const app = await open("./App.tsx", desktop);
  await app.waitFor("id:operator");
  expect(app.shows("请填写经办人")).toBe(false);
  await app.keyboard.press("enter");
  await app.waitFor("请填写经办人");
  expect(app.shows("尚未设置经办人")).toBe(true);
});

test("settings validate, apply density and survive a page change", async () => {
  const app = await open("./App.tsx", desktop);
  await app.press("id:save");
  await app.waitFor("请填写经办人");
  await app.type("id:operator", "Lin");
  await app.press("id:compact");
  expect(app.layout("id:orders")?.height).toBe(32);
  await app.press("id:save");
  await app.waitFor("已保存 · Lin");
  expect(app.layout("id:orders")?.height).toBe(28);
  await app.press("id:orders");
  await app.waitFor("当前经办人 · Lin");
  await app.type("id:query", "松涛 STUDIO");
  await app.waitFor("role:cell[PO-103]");
  expect(app.shows("role:cell[PO-101]")).toBe(false);
  await app.press("id:settings");
  expect(app.value("id:operator")).toBe("Lin");
});

test("search resets selection, Escape discards and confirmation updates one order", async () => {
  const app = await open("./App.tsx", desktop);
  await app.press("id:orders");
  await app.press("role:cell[PO-101]");
  expect(app.enabled("id:ship")).toBe(false);
  await app.press("id:settings");
  await app.type("id:operator", "Lin");
  await app.press("id:save");
  await app.press("id:orders");
  await app.press("role:cell[PO-101]");
  expect(app.enabled("id:ship")).toBe(true);
  await app.type("id:query", "102");
  expect(app.enabled("id:ship")).toBe(false);
  expect(app.shows("role:cell[PO-101]")).toBe(false);
  // Both orders occupy the first row. NSH 0.9 can treat the second press
  // at that position as a double-click and open the dialog via onActivate.
  await app.wait(650);
  await app.press("role:cell[PO-102]");
  const status = "id:" + ui.gridCellID({ grid: "table", row: "PO-102", column: "status" });
  expect(app.accessibility(status)?.name).toBe("待发货");
  await app.press("id:ship");
  await app.waitFor("Lin · PO-102 · 竹林");
  await app.keyboard.press("escape");
  await app.waitFor("role:dialog", { state: "gone" });
  expect(app.shows("role:cell[待发货]")).toBe(true);
  await app.press("id:ship");
  await app.press("label:确认提交");
  await app.waitFor("role:cell[已发货]");
  expect(app.accessibility(status)?.name).toBe("已发货");
  expect(app.enabled("id:ship")).toBe(false);
  await app.press("id:settings");
  await app.press("id:orders");
  expect(app.count("role:cell[已发货]")).toBe(2);
  expect(app.count("role:cell[待发货]")).toBe(1);
});
