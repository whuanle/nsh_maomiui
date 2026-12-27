import { expect, open, test } from "nsh/test";
import { createWindowManager, defineWindow } from "../src/framework/shell/window-manager";

const note = defineWindow<number, string>({
  name: "note", multiple: true, group: "workspace",
  restore: (value): value is number => typeof value === "number",
  render: () => null,
});

test("window registration, identity, scoped messages and results survive races", async () => {
  const manager = createWindowManager();
  const settings = defineWindow({ name: "settings", render: () => null });
  const first = manager.open(settings, undefined);
  expect(manager.open(settings, undefined)).toBe(first);
  expect(manager.openDialog(settings, undefined)).toBe(first.result);
  expect(() => manager.openDialog(note, 1, { parent: "missing" })).toThrow("Missing parent");
  expect(() => manager.register({ ...settings })).toThrow("Duplicate");
  const order = manager.open(note, 1042);
  const other = manager.open(note, 1043);
  expect(order.id).not.toBe(other.id);
  expect(manager.open(note, 1042, { id: order.id })).toBe(order);
  expect(() => manager.open(note, 0, { id: first.id })).toThrow("duplicate");
  const messages: unknown[] = [];
  const unsubscribe = order.onMessage(value => messages.push(value));
  manager.send(other.id, "wrong");
  manager.send(order.id, "correct");
  unsubscribe();
  manager.send(order.id, "ignored");
  expect(messages).toEqual(["correct"]);
  let approve!: (allowed: boolean) => void;
  order.onBeforeClose(() => new Promise<boolean>(resolve => { approve = resolve; }));
  const pending = order.confirm("saved");
  expect(await order.close()).toBe(false);
  approve(true);
  expect(await pending).toBe(true);
  expect(await order.result).toEqual({ confirmed: true, value: "saved" });
  const replacement = manager.open(note, 99, { id: order.id });
  expect(await order.close()).toBe(false);
  expect(order.focus()).toBe(false);
  expect(replacement.focus()).toBe(true);
  expect(await manager.closeAll("workspace")).toBe(true);
  expect(manager.windows().map(item => item.name)).toEqual(["settings"]);
});

test("a child veto keeps the entire family, then parent close settles every result", async () => {
  const manager = createWindowManager();
  const parent = manager.open(note, 1);
  const sibling = manager.open(note, 2, { parent: parent.id });
  const dialog = manager.open(note, 3, { parent: parent.id, modal: true });
  const remove = dialog.onBeforeClose(() => false);
  expect(await parent.close()).toBe(false);
  expect(manager.windows()).toHaveLength(3);
  remove();
  expect(await parent.close()).toBe(true);
  expect(await sibling.result).toEqual({ confirmed: false, reason: "parentClose" });
  expect(await dialog.result).toEqual({ confirmed: false, reason: "parentClose" });
  expect(manager.windows()).toHaveLength(0);
});

test("session restore accepts registered, validated nonmodal entries exactly once", async () => {
  const original = createWindowManager();
  const id = original.open(note, 19).id;
  original.open(note, 20, { modal: true });
  original.open(defineWindow({ name: "temporary", render: () => null }), undefined);
  const session = original.snapshot();
  expect(session.windows).toHaveLength(1);
  session.windows.push({ name: "note", id: "bad", parentId: null, params: "invalid" });
  session.windows.push({ name: "unknown", id: "unknown", parentId: null });
  const next = createWindowManager();
  next.register(note);
  expect(next.restore(null)).toBe(0);
  expect(next.restore({ version: 2, windows: session.windows })).toBe(0);
  expect(next.restore(session)).toBe(1);
  expect(next.restore(session)).toBe(0);
  expect(next.open(note, 22).id).not.toBe(id);
  expect(next.snapshot().windows[0].params).toBe(19);
});

test("restoring a reordered workspace keeps parents and skips orphaned or cyclic records", async () => {
  const manager = createWindowManager();
  manager.register(note);
  expect(manager.restore({ version: 1, windows: [
    { name: "note", id: "child", params: 2, parentId: "root" },
    { name: "note", id: "orphan", params: 3, parentId: "missing" },
    { name: "note", id: "cycle-a", params: 4, parentId: "cycle-b" },
    { name: "note", id: "cycle-b", params: 5, parentId: "cycle-a" },
    { name: "note", id: "root", params: 1, parentId: null },
  ] })).toBe(2);
  expect(manager.windows().map(win => win.id)).toEqual(["root", "child"]);
  expect(await manager.close("root")).toBe(true);
  expect(manager.windows()).toHaveLength(0);
});

const start = () => open("./window-manager.fixture.tsx", { platform: "windows", width: 640, height: 640 });

test("managed dialog inherits the source page and has its own window, guards and result", async () => {
  const app = await start();
  await app.press("Edit");
  await app.waitFor("editor/main/Alice/1042");
  await app.press("Send self");
  await app.waitFor("delivered");
  await app.press("Dismiss");
  expect(app.shows("Apply")).toBe(true);
  if (app.windowIds().includes("editor")) {
    await app.window("editor").pressClose();
    expect(app.shows("Apply")).toBe(true);
  }
  await app.press("Apply");
  await app.waitFor("saved 1042");
  await app.waitFor("closed");
  await app.press("Edit");
  await app.waitFor("Allow closing");
  await app.press("Allow closing");
  if (app.windowIds().includes("editor")) await app.window("editor").pressClose();
  else await app.press("Dismiss");
  await app.waitFor("close");
  expect(app.shows("Apply")).toBe(false);
});

test("app, page and window lifecycle deliver host events and dispose listeners", async () => {
  const app = await start();
  for (const event of ["start", "ready", "enter"]) expect(app.shows(event)).toBe(true);
  await app.press("Leave");
  await app.waitFor("leave");
  await app.waitFor("dispose");
  try { await app.reopen(); }
  catch (error) {
    if (error instanceof Error && error.message.includes("headless only")) return;
    throw error;
  }
  await app.waitFor("reopen");
  await app.setLifecycle("background");
  await app.waitFor("background");
  expect(app.shows("pause")).toBe(false);
  await app.setLifecycle("inactive");
  await app.setLifecycle("active");
  await app.waitFor("foreground");
  await app.wake();
  await app.waitFor("wake");
  await app.quitRequest();
  await app.waitFor("veto");
  expect(app.quit()).toBe(false);
});
