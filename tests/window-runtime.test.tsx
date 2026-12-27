import { expect, open, test } from "nsh/test";
import { createWindowRegistry } from "../src/framework/runtime/windows";

const storage = { async getItem() { return null; }, async setItem() {} };

test("a forced close during a guard invalidates the family transaction and stale callbacks", async () => {
  const registry = createWindowRegistry({ storage });
  registry.register({ name: "note", multiple: true });
  const parent = registry.open("note", 1);
  const child = registry.open("note", 2, { parent: parent.id });
  const sibling = registry.open("note", 3, { parent: parent.id });
  let approve!: (value: boolean) => void;
  child.onBeforeClose(() => new Promise<boolean>(resolve => { approve = resolve; }));
  const attempt = parent.confirm("saved");
  expect(await sibling.close()).toBe(false);
  expect(() => registry.open("note", 4, { parent: parent.id })).toThrow("parent");
  registry.hostClosed(child);
  expect(await child.result).toEqual({ confirmed: false, reason: "close" });
  const replacement = registry.open("note", 5, { id: child.id });
  registry.hostClosed(child);
  approve(true);
  expect(await attempt).toBe(false);
  expect(registry.windows().map(item => item.id)).toEqual([parent.id, sibling.id, replacement.id]);
  expect(await parent.close()).toBe(true);
  expect(await sibling.result).toEqual({ confirmed: false, reason: "parentClose" });
  expect(await parent.result).toEqual({ confirmed: false, reason: "close" });
  expect(replacement.focus()).toBe(true);
});

test("disposing during a guard settles all results once and invalidates pending reads", async () => {
  let load!: (raw: string) => void;
  const registry = createWindowRegistry({ storage: {
    ...storage, getItem: () => new Promise<string>(resolve => { load = resolve; }),
  } });
  registry.register({ name: "note", multiple: true, restore: () => true });
  const parent = registry.open("note", undefined);
  const child = registry.open("note", undefined, { parent: parent.id });
  let approve!: (value: boolean) => void;
  parent.onBeforeClose(() => new Promise<boolean>(resolve => { approve = resolve; }));
  const attempt = parent.close();
  const read = registry.restoreSession("session");
  const saved = JSON.stringify(registry.snapshot());
  registry.dispose();
  registry.dispose();
  registry.mount();
  load(saved);
  approve(true);
  expect(await child.result).toEqual({ confirmed: false, reason: "disposed" });
  expect(await parent.result).toEqual({ confirmed: false, reason: "disposed" });
  expect(await attempt).toBe(false);
  expect(await read).toBe(0);
  expect(registry.windows()).toHaveLength(0);
});

test("a session contains detached, schema-checked JSON records only", () => {
  const registry = createWindowRegistry({ storage });
  registry.register({ name: "note", multiple: true, restore: value => !!value });
  const cyclic: { child?: unknown } = {};
  cyclic.child = cyclic;
  const params = { tags: ["one"] };
  registry.open("note", params);
  registry.open("note", cyclic);
  registry.open("note", { action: () => true });
  registry.open("note", { count: Infinity });
  registry.open("note", false);
  const saved = registry.snapshot();
  params.tags.push("two");
  expect(saved.windows).toHaveLength(1);
  expect(saved.windows[0].params).toEqual({ tags: ["one"] });
  expect(registry.restore({ version: 1, windows: [
    { id: "bad", name: "note", parentId: null, params: cyclic },
    { id: "valid", name: "note", parentId: null, params: { tags: [] } },
  ] })).toBe(1);
});

test("main reuses its services, workspaces isolate routes, pages and feedback, and dialogs inherit routes", async () => {
  const app = await open("./window-runtime.fixture.tsx", { platform: "windows", width: 840, height: 750 });
  await app.waitFor("root window 1");
  await app.waitFor("main/list/1/1/1");
  await app.press("main notify");
  await app.waitFor("main ready");
  await app.press("Open workspace");
  await app.waitFor("workspace/list/1/2/2");
  await app.press("workspace notify");
  await app.waitFor("workspace ready");
  expect(app.shows("main ready")).toBe(true);
  await app.press("workspace next");
  await app.waitFor("workspace/details/1/2/3");
  expect(app.shows("main/list/1/1/1")).toBe(true);
  await app.press("Preview");
  await app.waitFor("preview of details");
  await app.press("Return");
  await app.press("Save and close");
  await app.waitFor("released page-2,page-3,window-2");
  await app.waitFor("write-windows");
  expect(app.shows("workspace ready")).toBe(false);
  expect(app.shows("main ready")).toBe(true);
  await app.press("main next");
  await app.waitFor("main/details/1/1/4");
  await app.press("Restore");
  await app.waitFor("write-windows,read-windows");
  await app.waitFor("order 42");
  await app.waitFor("workspace/list/1/3/5");
});
