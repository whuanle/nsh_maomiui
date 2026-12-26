import { expect, open } from "nsh/test";

// Keep the same parent and host alive across all opens. Per-test teardown
// would hide resources retained until the process exits.
export async function runWindowCycles(entry: string, cycles: number) {
  const app = await open(entry, { platform: "windows", width: 460, height: 320 });
  await app.waitFor("Open A");
  async function checkpoint(completed: number) {
    await app.wait(1000);
    expect(app.windowIds()).toEqual(["main"]);
    console.log("CYCLE_IDLE", completed, Date.now());
    await app.wait(300);
  }
  await checkpoint(0);
  for (let n = 1; n <= cycles; n++) {
    const a = n % 2 === 1;
    await app.press(a ? "Open A" : "Open B");
    const input = "id:order-editor-customer";
    await app.waitFor(input);
    // The view can be mounted before Windows has activated the new panel.
    // Never replay an edit to cover up a missing input event.
    const editor = app.window("order-editor");
    await app.waitUntil(() => {
      const state = editor.state();
      return !!state?.visible && state.focused;
    });
    expect(app.windowIds()).toEqual(["main", "order-editor"]);
    expect(app.value(input)).toBe(a ? "Alice" : "Bob");
    const name = "Edit" + n;
    await app.clear(input);
    await app.waitUntil(() => app.value(input) === "");
    await app.type(input, name);
    await app.waitUntil(() => app.value(input) === name);
    let result: string;
    if (n % 3 === 1) {
      await app.press("保存");
      result = a ? "close A " + name + " draft" : "close B " + name + " paid";
    } else if (n % 3 === 2) {
      await app.press("取消");
      await app.waitFor("role:alertdialog");
      await app.keyboard.press("escape");
      await app.waitFor("role:alertdialog", { state: "gone" });
      expect(app.value(input)).toBe(name);
      await app.press("取消");
      await app.press("放弃");
      result = "close -";
    } else {
      await editor.pressClose();
      result = "closePress -";
    }
    await app.waitFor("text:" + n + " " + result);
    await app.waitUntil(() => editor.state() === null);
    editor.dispose();
    expect(app.count("id:order-editor-window")).toBe(0);
    expect(app.windowIds()).toEqual(["main"]);
    if (n % 10 === 0 || n === cycles) await checkpoint(n);
  }
  await app.window("main").pressClose();
  await app.waitUntil(() => app.window("main").state() === null);
  expect(app.windowIds()).toEqual([]);
}
