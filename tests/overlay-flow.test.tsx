import { expect, open, test } from "nsh/test";

const desktop = { platform: "windows", width: 1200, height: 800 } as const;
const overlays = "../cases/overlay-window-case.tsx";
const editor = "./order-editor.fixture.tsx";

test("dialog confirm, explicit cancel and Escape have distinct results", async () => {
  const app = await open(overlays, desktop);
  await app.press("id:overlay-open-dialog");
  await app.press("确认");
  await app.waitFor("对话框已关闭（confirm）");
  expect(app.shows("confirm × 1")).toBe(true);
  await app.press("id:overlay-open-dialog");
  await app.press("取消");
  await app.waitFor("对话框已关闭（cancelPress）");
  await app.press("id:overlay-open-dialog");
  await app.keyboard.press("escape");
  await app.waitFor("对话框已关闭（escape (cancel)）");
  expect(app.shows("confirm × 1")).toBe(true);
});

test("nested modal consumes Escape first and keyboard focus returns to the opener", async () => {
  const app = await open(overlays, desktop);
  await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog");
  await app.press("id:nested-open");
  await app.waitFor("role:alertdialog");
  await app.keyboard.press("escape");
  await app.waitFor("role:alertdialog", { state: "gone" });
  expect(app.shows("role:dialog")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitFor("role:dialog", { state: "gone" });
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog");
  // Three buttons. Crossing either end must keep the keyboard in the modal.
  for (const key of ["tab", "tab", "tab", "shift+tab", "tab"]) {
    await app.keyboard.press(key);
    expect(app.shows("role:dialog")).toBe(true);
    expect(app.shows("id:background-focused")).toBe(false);
  }
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("role:alertdialog") || app.shows("对话框已关闭（confirm）") || app.shows("对话框已关闭（cancelPress）"));
});

test("sheet and popover close on Escape, outside press is reported separately", async () => {
  const app = await open(overlays, desktop);
  await app.press("id:overlay-sheet");
  await app.waitFor("id:sheet-content");
  await app.keyboard.press("escape");
  await app.waitFor("Sheet · escape (cancel)");
  await app.waitFor("id:sheet-content", { state: "gone" });
  await app.press("id:overlay-popover");
  await app.waitFor("id:popover-content");
  await app.press("id:overlay-toast");
  await app.waitFor("Popover · pressOutside");
  await app.press("id:overlay-popover");
  await app.keyboard.press("escape");
  await app.waitFor("Popover · escape (cancel)");
});

test("menu and right click context menu dispatch the selected command", async () => {
  const app = await open(overlays, desktop);
  await app.press("id:overlay-menu");
  await app.press("编辑订单");
  await app.waitFor("Menu · select");
  expect(app.shows("edit × 1")).toBe(true);
  await app.press("id:overlay-menu");
  await app.keyboard.press("escape");
  await app.waitFor("Menu · escape (cancel)");
  expect(app.shows("edit × 1")).toBe(true);
  await app.rightClick("id:overlay-context");
  await app.press("编辑订单");
  await app.waitFor("ContextMenu · select");
  expect(app.shows("edit × 2")).toBe(true);
  await app.rightClick("id:overlay-context");
  await app.keyboard.press("escape");
  await app.waitFor("ContextMenu · escape (cancel)");
});

test("toast stack action runs once and dismisses the notification", async () => {
  const app = await open(overlays, desktop);
  await app.press("id:overlay-toast");
  await app.waitFor("案例已保存");
  await app.press("撤销");
  await app.waitFor("undo × 1");
  await app.waitFor("案例已保存", { state: "gone" });
  expect(app.shows("undo × 1")).toBe(true);
});

test("toast action and dismissal run once even when pressed again during exit", async () => {
  const app = await open("./toast.fixture.tsx", { ...desktop, host: { params: { holdExit: true } } });
  await app.press("undo");
  await app.waitFor("ending");
  await app.press("undo");
  expect(app.shows("actions 1 dismissals 1")).toBe(true);
  await app.press("finish exit");
  await app.waitFor("undo", { state: "gone" });
  expect(app.shows("actions 1 dismissals 1")).toBe(true);
});

test("a replacement toast with the same id gets its own action during exit", async () => {
  const app = await open("./toast.fixture.tsx", desktop);
  await app.press("start replacement");
  await app.press("replace");
  await app.waitFor("actions 1");
  await app.press("replace");
  expect(app.shows("actions 2")).toBe(true);
  await app.waitFor("empty");
});

test("toast pauses its remaining duration, expires once and detaches on unmount", async () => {
  const app = await open("./toast.fixture.tsx", desktop);
  await app.press("push");
  await app.waitFor("present");
  await app.press("pause");
  await app.wait(1500);
  expect(app.shows("present")).toBe(true);
  await app.press("resume");
  await app.waitFor("expired 1");
  await app.waitFor("empty");
  await app.press("push");
  await app.press("unmount");
  await app.wait(1500);
  expect(app.shows("expired 1")).toBe(true);
  expect(app.shows("disposed")).toBe(true);
});

test("editor discards A, opens a fresh B, and saves only the opening snapshot once", async () => {
  // Headless sizes child modals against the main viewport. Match the editor size.
  const app = await open(editor, { ...desktop, width: 460, height: 320 });
  await app.press("Open A");
  await app.waitFor("id:order-editor-customer");
  expect(app.value("id:order-editor-customer")).toBe("Alice");
  await app.clear("id:order-editor-customer");
  await app.type("id:order-editor-customer", "discard me");
  await app.press("取消");
  await app.waitFor("role:alertdialog");
  await app.keyboard.press("escape");
  await app.waitFor("role:alertdialog", { state: "gone" });
  expect(app.value("id:order-editor-customer")).toBe("discard me");
  await app.press("取消");
  await app.press("放弃");
  await app.waitFor("1 close -");
  await app.press("Open B");
  await app.waitFor("id:order-editor-customer");
  expect(app.value("id:order-editor-customer")).toBe("Bob");
  await app.clear("id:order-editor-customer");
  await app.type("id:order-editor-customer", "Bob II");
  await app.press("Open A");
  expect(app.count("id:order-editor-window")).toBe(1);
  if (!app.shows("web")) expect(app.windowIds()).toEqual(["main", "order-editor"]);
  expect(app.value("id:order-editor-customer")).toBe("Bob II");
  await app.press("保存");
  await app.waitFor("2 close B Bob II paid");
  await app.waitFor("id:order-editor-window", { state: "gone" });
  if (!app.shows("web")) await app.waitUntil(() => app.window("order-editor").state() === null);
  expect(app.shows("2 close B Bob II paid")).toBe(true);
});

test("host close and parent close release the editor without saving", async () => {
  const app = await open(editor, desktop);
  await app.press("Open A");
  await app.waitFor("id:order-editor-window");
  if (app.shows("web")) {
    // Web renders Window inline. Exercise the same close callback via its own UI.
    await app.press("取消");
    await app.press("放弃");
    await app.waitFor("1 close -");
    await app.waitFor("id:order-editor-window", { state: "gone" });
    return;
  }
  await app.window("order-editor").pressClose();
  await app.waitFor("1 closePress -");
  await app.press("Open A");
  await app.waitFor("id:order-editor-window");
  await app.window("main").pressClose();
  await app.waitUntil(() => app.window("order-editor").state() === null);
  // Windows reports parentClose once. Headless tears down the parent owner
  // first and can omit the callback. Neither may save or emit extra results.
  expect(["1 closePress -", "2 parentClose -"]).toContain(app.storage()["editor-close"]);
});
