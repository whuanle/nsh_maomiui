import { expect, open, test } from "nsh/test";
import { createApplication, createServiceToken } from "../src/framework/shell/application-modules";
import { createServiceScope } from "../src/framework/shell/service-scope";

test("service scopes share application services and independently own window, page and transient services", () => {
  const account = createServiceToken<object>("account");
  const workspace = createServiceToken<object>("workspace");
  const draft = createServiceToken<object>("draft");
  const request = createServiceToken<object>("request");
  const releases: string[] = [];
  const root = createServiceScope([
    account.provide(() => ({}), "singleton", () => releases.push("account")),
    workspace.provide(() => ({}), "window", () => releases.push("window")),
    draft.provide(() => ({}), "page", () => releases.push("page")),
    request.provide(() => ({}), "transient", () => releases.push("request")),
  ]);
  const a = root.fork("window");
  const first = a.fork("page");
  const second = a.fork("page");
  const b = first.fork("window");
  expect(first.get(account) === b.get(account)).toBe(true);
  expect(first.get(workspace) === second.get(workspace)).toBe(true);
  expect(first.get(workspace) === b.get(workspace)).toBe(false);
  expect(first.get(draft) === first.get(draft)).toBe(true);
  expect(first.get(draft) === second.get(draft)).toBe(false);
  expect(first.get(request) === first.get(request)).toBe(false);
  a.dispose();
  expect(releases).toEqual(["page", "request", "request", "page", "window"]);
  expect(() => first.get(account)).toThrow("disposed");
  expect(b.get(account) === root.get(account)).toBe(true);
  root.dispose();
  root.dispose();
  expect(releases.slice(-2)).toEqual(["window", "account"]);
});

test("dependency cycles, duplicate tokens and capturing page services in an application singleton fail early", () => {
  const a = createServiceToken<number>("a");
  const b = createServiceToken<number>("b");
  const root = createServiceScope([a.provide(s => s.get(b)), b.provide(s => s.get(a))]);
  expect(() => root.get(a)).toThrow("Circular");
  expect(() => createServiceScope([a.provide(() => 1), a.provide(() => 2)])).toThrow("Duplicate");
  const other = createServiceScope([a.provide(s => s.get(b)), b.provide(() => 5, "page")]);
  expect(() => other.fork("page").get(a)).toThrow("requires a page");
});

test("module startup validates menus and unwinds successful setup on failure", () => {
  const events: string[] = [];
  const home = { name: "home", routes: { home: "/" }, pages: { home: () => null }, setup: () => {
    events.push("start");
    return () => { events.push("stop"); };
  } };
  expect(() => createApplication({ initial: "/", modules: [home, home] })).toThrow("Duplicate module");
  expect(() => createApplication({ initial: "/", modules: [home, { name: "catalog",
    menus: [{ id: "tools", commands: ["absent"] }] }] })).toThrow("Unknown menu command");
  expect(events).toEqual([]);
  expect(() => createApplication({
    initial: "/", modules: [home],
    get theme(): never { throw new Error("invalid theme"); },
  })).toThrow("invalid theme");
  expect(events).toEqual(["start", "stop"]);
  events.length = 0;
  expect(() => createApplication({ initial: "/", modules: [home, { name: "bad",
    setup: () => { throw new Error("invalid settings"); } }] })).toThrow("invalid settings");
  expect(events).toEqual(["start", "stop"]);
});

test("lazy modules retry, reuse a successful load, translate mounted pages and release page services", async () => {
  const app = await open("./application-modules.fixture.tsx", { platform: "windows", width: 800, height: 600 });
  await app.waitFor("Ada · 1 · loads 0 · released 0");
  await app.press("Settings");
  await app.waitFor("Retry");
  await app.press("Retry");
  await app.waitFor("设置 · 1/1");
  await app.press("Translate");
  await app.waitFor("Preferences · 1/1");
  await app.press("Home");
  await app.waitFor("Ada · 1 · loads 2 · released 1");
  await app.press("Settings");
  await app.waitFor("Preferences · 1/2");
  expect(app.shows("Ada · 1 · loads 2 · released 1")).toBe(true);
});
