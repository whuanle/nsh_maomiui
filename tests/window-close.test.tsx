import { expect, open, test } from "nsh/test";
import { createWindowRegistry } from "../src/framework/runtime/windows";

const storage = { async getItem() { return null; }, async setItem() {} };

test("disposal settles a managed child before its parent across an explicit intermediate window", async () => {
  const registry = createWindowRegistry({ storage });
  registry.register({ name: "editor", multiple: true });
  const parent = registry.open("editor", 1);
  registry.registerScope("inspector", parent.id);
  const child = registry.open("editor", 2, { parent: "inspector" });
  const order: number[] = [];
  const settled = [parent, child].map(handle => handle.result.then(() => order.push(handle.params)));
  registry.dispose();
  await Promise.all(settled);
  expect(order).toEqual([2, 1]);
});

test("an explicit parent checks every managed descendant and freezes new children during a close", async () => {
  const registry = createWindowRegistry({ storage });
  const release = registry.registerScope("main");
  registry.registerScope("inspector", "main");
  registry.register({ name: "editor", multiple: true });
  const first = registry.open("editor", 1, { parent: "main" });
  const other = registry.open("editor", 2, { parent: "inspector" });
  const nested = registry.open("editor", 3, { parent: other.id });
  const events: string[] = [];
  let approve!: (value: boolean) => void;
  first.onBeforeClose(reason => { events.push(reason); return true; });
  const remove = nested.onBeforeClose(() => new Promise<boolean>(resolve => { approve = resolve; }));
  const commit = () => events.push("closed");
  const attempt = registry.requestScopeClose("main", commit);
  expect(await registry.requestScopeClose("main", commit)).toBe(false);
  expect(() => registry.open("editor", 4, { parent: "main" })).toThrow("parent");
  expect(() => registry.open("editor", 5, { parent: "inspector" })).toThrow("parent");
  approve(false);
  expect(await attempt).toBe(false);
  expect(events).toEqual(["parentClose"]);
  expect(registry.windows()).toHaveLength(3);
  remove();
  expect(await registry.requestScopeClose("main", commit)).toBe(true);
  expect(events).toEqual(["parentClose", "parentClose", "closed"]);
  for (const child of [first, other, nested]) {
    expect(await child.result).toEqual({ confirmed: false, reason: "parentClose" });
  }
  release();
});

test("forced parent teardown ignores a veto and stale decisions cannot close its replacement", async () => {
  const registry = createWindowRegistry({ storage });
  const release = registry.registerScope("main");
  registry.register({ name: "editor" });
  const child = registry.open("editor", 1, { parent: "main" });
  let approve!: (value: boolean) => void;
  child.onBeforeClose(() => new Promise<boolean>(resolve => { approve = resolve; }));
  let commits = 0;
  const pending = registry.requestScopeClose("main", () => { commits++; });
  release();
  expect(await child.result).toEqual({ confirmed: false, reason: "parentClose" });
  registry.registerScope("main");
  const replacement = registry.open("editor", 2, { parent: "main" });
  approve(true);
  expect(await pending).toBe(false);
  expect(commits).toBe(0);
  expect(replacement.focus()).toBe(true);
});

test("a per-opening native requirement survives a session transfer to a dialog-only host", () => {
  const desktop = createWindowRegistry({ storage, native: true });
  const web = createWindowRegistry({ storage });
  const policy = { name: "note", multiple: true, restore: () => true };
  desktop.register(policy);
  web.register(policy);
  desktop.open("note", 1, { requireNative: true });
  const ordinary = desktop.open("note", 2);
  expect(web.restore(desktop.snapshot())).toBe(1);
  expect(web.windows().map(item => item.id)).toEqual([ordinary.id]);
});

for (const id of ["adapter", "custom"]) {
  test(id + " close press waits for child approval and preserves the close cause", async () => {
    const app = await open("./window-close.fixture.tsx", { platform: "windows", width: 760, height: 580 });
    if (app.shows("Try native")) return;
    await app.press("Edit from " + id);
    await app.waitFor("Allow closing");
    await app.window(id).pressClose();
    await app.waitFor("guard-parentClose");
    expect(app.windowIds().includes(id)).toBe(true);
    expect(app.windowIds().includes("editor")).toBe(true);
    await app.press("Allow closing");
    await app.window(id).pressClose();
    await app.waitFor(id + "-closePress");
    await app.waitFor("result-parentClose");
    expect(app.windowIds().includes(id)).toBe(false);
    expect(app.windowIds().includes("editor")).toBe(false);
  });
}

test("dialog-only hosts report unsupported requirements and keep default fallback available", async () => {
  const app = await open("./window-close.fixture.tsx", { platform: "web", width: 760, height: 580 });
  if (!app.shows("Try native")) return;
  await app.press("Try native");
  await app.waitFor("unsupported");
  await app.waitFor("ERR_FEATURE_UNAVAILABLE_ON_PLATFORM");
  await app.waitFor("restored-0");
  expect(app.shows("Native studio")).toBe(false);
  await app.press("Edit from main");
  await app.waitFor("Allow closing");
});
