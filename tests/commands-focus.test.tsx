import { expect, open, test } from "nsh/test";
import { defineCommand } from "../src/framework/commands";
import { createUndoManager } from "../src/framework/shell/undo";

const start = () => open("./commands-focus.fixture.tsx", { platform: "windows", width: 580, height: 760 });

test("switch content templates follow local checked state and retain the native control", async () => {
  const app = await start();
  expect(app.shows("text:Off")).toBe(true);
  await app.press("role:switch[Notifications]");
  await app.waitFor("text:On");
  await app.press("id:switch");
  await app.waitFor("text:Off");
});

test("a command shares state across a shortcut, button, toolbar, menu and palette", async () => {
  const app = await start();
  await app.keyboard.press("mod+shift+k");
  expect(app.shows("text:count:1")).toBe(true);
  await app.press("id:save");
  await app.press("id:tools >> role:button[Save]");
  await app.press("id:menu");
  await app.press("role:menuitem");
  expect(app.shows("text:count:4")).toBe(true);
  expect(app.enabled("id:save")).toBe(false);
  expect(app.enabled("role:option[Save]")).toBe(false);
  await app.keyboard.press("mod+shift+k");
  expect(app.shows("text:count:4")).toBe(true);
});

test("ordered focus skips disabled items, wraps, and restores the invoking control", async () => {
  const app = await start();
  await app.waitFor("text:focus:first/0");
  await app.keyboard.press("shift+tab");
  await app.waitFor("text:focus:second/0");
  await app.keyboard.press("tab");
  await app.waitFor("text:focus:first/0");
  await app.keyboard.press("tab");
  await app.waitFor("text:focus:opener/0");
  await app.keyboard.press("enter");
  await app.waitFor("id:inner");
  await app.type("id:inner", "Data");
  await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitFor("id:inner", { state: "gone" });
  await app.waitFor("text:focus:opener/0");
});

test("focused scope takes a shortcut, composing text suppresses it, leaving restores it", async () => {
  const app = await start();
  await app.type("id:second", "x");
  await app.keyboard.press("mod+shift+k");
  expect(app.shows("Inner saved")).toBe(true);
  expect(app.shows("text:count:0")).toBe(true);
  await app.type("id:first", "y");
  try {
    await app.compose("id:first", "ni");
    await app.keyboard.press("mod+shift+k");
    expect(app.shows("text:count:0")).toBe(true);
    await app.compose("id:first", "");
  } catch (error) {
    if (!(error instanceof Error && error.message === "`compose` runs headless and on macOS for now")) throw error;
  }
  await app.keyboard.press("mod+shift+k");
  expect(app.shows("text:count:1")).toBe(true);
});

test("async commands guard re-entry and recover after an error", async () => {
  let reject!: (reason: Error) => void;
  let calls = 0;
  const save = defineCommand({ id: "save", label: "Save", execute: () => {
    if (++calls === 1) return new Promise<void>((_, fail) => { reject = fail; });
  } });
  const pending = save.execute();
  expect(save.busy()).toBe(true);
  expect(await save.execute()).toBe(false);
  reject(new Error("offline"));
  expect(await pending).toBe(false);
  expect(save.error() instanceof Error).toBe(true);
  expect(await save.execute()).toBe(true);
  expect(save.error()).toBe(null);
});

test("bounded undo history preserves failed steps and drops abandoned branches", async () => {
  const history = createUndoManager({ limit: 2 });
  let total = 0;
  let fail = true;
  function add(n: number) {
    return history.execute({
      label: String(n),
      execute: () => { total += n; },
      undo: async () => {
        if (fail) throw new Error("retry");
        total -= n;
      },
    });
  }
  await add(1);
  await add(2);
  await add(3);
  const pending = history.undo();
  expect(history.clear()).toBe(false);
  expect(await pending.catch(() => false)).toBe(false);
  expect(history.undoLabel()).toBe("3");
  fail = false;
  await history.undo();
  await history.undo();
  expect(await history.undo()).toBe(false);
  expect(total).toBe(1);
  await history.redo();
  expect(total).toBe(3);
  await add(10);
  expect(history.canRedo()).toBe(false);
  expect(total).toBe(13);
});
