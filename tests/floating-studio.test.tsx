import { expect, open, test } from "nsh/test";

const start = () => open("../cases/floating-studio-case.tsx", { platform: "windows", width: 820, height: 590 });

test("an assistant click focuses the field, collapse and hide preserve the draft", async () => {
  const app = await start();
  await app.press("id:floating-still");
  await app.press("id:floating-agent");
  await app.waitFor("id:floating-orb");
  const agent = app.window("maomi-float-agent");
  const entry = agent.state();
  if (entry) expect(entry.focused).toBe(false);
  await app.press("id:floating-orb");
  await app.waitFor("id:floating-draft");
  if (entry) {
    await app.waitUntil(() => agent.state()?.bounds.size.width === 358);
    await app.keyboard.press("a");
    expect(app.value("id:floating-draft")).toBe("a");
  }
  await app.type("id:floating-draft", "draft");
  const draft = app.value("id:floating-draft");
  await app.press("id:floating-fold");
  await app.waitFor("id:floating-orb");
  if (entry) {
    await app.waitUntil(() => agent.state()?.bounds.size.width === 76);
    expect(agent.state()?.bounds.origin.x).toBe(entry.bounds.origin.x);
    expect(agent.state()?.focused).toBe(false);
  }
  await app.press("id:floating-orb");
  await app.waitFor("id:floating-draft");
  expect(app.value("id:floating-draft")).toBe(draft);
  await app.press("id:floating-hide");
  if (entry) await app.waitUntil(() => agent.state()?.visible === false);
  await app.press("id:floating-show");
  await app.waitFor("id:floating-draft");
  expect(app.value("id:floating-draft")).toBe(draft);
  await app.press("id:floating-send");
  await app.waitFor("已记下 · " + draft);
});

test("drag does not click, and only the entry frame survives closing the expanded panel", async () => {
  const app = await start();
  await app.press("id:floating-agent");
  await app.waitFor("id:floating-orb");
  const agent = app.window("maomi-float-agent");
  const before = agent.state();
  if (!before) {
    expect(app.shows("此宿主不支持独立窗口，以下操作在页内预览。")).toBe(true);
    return;
  }
  await app.drag("id:floating-orb", { x: 72, y: 38 });
  await app.waitUntil(() => agent.state()?.bounds.origin.x === before.bounds.origin.x + 72);
  expect(app.shows("id:floating-draft")).toBe(false);
  const moved = agent.state()!.bounds;
  expect(moved.origin.y).toBe(before.bounds.origin.y + 38);
  await app.press("id:floating-orb");
  await app.waitFor("id:floating-draft");
  await app.press("id:floating-close");
  await app.waitUntil(() => agent.state() === null);
  await app.press("id:floating-show");
  await app.waitFor("id:floating-orb");
  expect(agent.state()?.bounds.size.width).toBe(76);
  expect(agent.state()?.bounds.origin.x).toBe(moved.origin.x);
  expect(agent.state()?.bounds.origin.y).toBe(moved.origin.y);
});

test("repeated switching and closing does not duplicate counter callbacks or leave a window", async () => {
  const app = await start();
  for (let count = 1; count <= 3; count++) {
    await app.press("id:floating-pet");
    await app.waitFor("id:floating-cat");
    await app.press("id:floating-cat");
    await app.press("id:floating-tools");
    await app.waitFor("id:floating-add");
    await app.press("id:floating-add");
    expect(app.shows(String(count))).toBe(true);
    await app.press("id:floating-close");
    await app.waitFor("未打开");
    expect(app.window("maomi-float-tools").state()).toBe(null);
    expect(app.window("maomi-float-pet").state()).toBe(null);
  }
});

test("non-desktop host presents an interactive inline preview and keeps an external exit", async () => {
  const app = await open("../cases/floating-studio-case.tsx", { platform: "web", width: 490, height: 900 });
  await app.press("id:floating-agent");
  await app.waitFor("id:floating-orb");
  if (!app.shows("选择一个入口。拖动可调整位置，点击小猫或助手试试。")) {
    expect(app.shows("页内预览不改变桌面、焦点或任务栏。")).toBe(true);
  }
  await app.press("id:floating-orb");
  await app.waitFor("id:floating-draft");
  await app.press("id:floating-close");
  await app.waitFor("未打开");
  expect(app.shows("id:floating-draft")).toBe(false);
});

test("one teardown and one host close callback per open session", async () => {
  const app = await open("./floating-control.fixture.tsx", { platform: "windows" });
  if (app.shows("Inline")) return;
  for (let cycle = 0; cycle < 3; cycle++) {
    await app.waitFor("Active 1 disposed " + cycle + " callbacks " + cycle);
    await app.press("Close host");
    await app.waitFor("Active 0 disposed " + (cycle + 1) + " callbacks " + (cycle + 1));
    expect(app.window("widget").state()).toBe(null);
    if (cycle < 2) await app.press("Reopen");
  }
});

test("drag previews follow the pointer before drop and leave only the original widget afterwards", async () => {
  const app = await start();
  for (const [mode, handle] of [["pet", "cat"], ["agent", "orb"], ["tools", "grip"]]) {
    await app.press("id:floating-" + mode);
    await app.waitFor("id:floating-" + handle);
    const id = "maomi-float-" + mode;
    const widget = app.window(id);
    const preview = app.window(id + "-drag");
    const start = widget.state()?.bounds;
    if (!start) return;
    const delta = { x: 156, y: 94 };
    const end = { x: start.origin.x + delta.x, y: start.origin.y + delta.y };
    let held = false;
    try {
      await app.dragAndHold("id:floating-" + handle, delta);
      held = true;
    } catch (error) {
      // The AppKit driver only supports complete gestures.
      if (!(error instanceof Error && error.message.startsWith("`dragAndHold` runs headless"))) throw error;
      await app.drag("id:floating-" + handle, delta);
    }
    if (held) {
      await app.waitUntil(() => preview.state()?.bounds.origin.x === end.x);
      expect(preview.state()?.bounds.origin.y).toBe(end.y);
      expect(preview.state()?.bounds.size).toEqual(start.size);
      expect(preview.state()?.focused).toBe(false);
      expect(widget.state()?.bounds).toEqual(start);
      await app.drop();
    }
    await app.waitUntil(() => widget.state()?.bounds.origin.x === end.x && !preview.state());
    expect(widget.state()?.bounds.origin.y).toBe(end.y);
    expect(app.shows("id:floating-draft")).toBe(false);
    if (mode === "pet") {
      expect(app.shows("喵～ 我在这里陪你。")).toBe(false);
      const bubble = app.window("maomi-float-pet-notice");
      await app.waitUntil(() => bubble.state()?.bounds.origin.y === end.y - 68);
    }
  }
});

test("pet notifications replay, follow visibility, and show a saved note without taking focus", async () => {
  const app = await start();
  await app.press("id:floating-pet");
  await app.waitFor("你好，我是蓝莓");
  await app.press("id:floating-cat");
  await app.waitFor("喵～ 我在这里陪你。");
  await app.press("id:pet-dismiss");
  expect(app.shows("id:pet-notice")).toBe(false);
  await app.press("id:pet-bell");
  await app.waitFor("喵～ 我在这里陪你。");
  await app.press("id:pet-note");
  await app.waitFor("id:floating-draft");
  expect(app.shows("id:pet-notice")).toBe(false);
  await app.type("id:floating-draft", "散步");
  await app.press("id:floating-send");
  await app.waitFor("笔记已保存");
  expect(app.shows("散步")).toBe(true);
  expect(app.shows("id:floating-draft")).toBe(false);
  const bubble = app.window("maomi-float-pet-notice");
  if (bubble.state()) expect(bubble.state()?.focused).toBe(false);
  await app.press("id:floating-hide");
  await app.waitUntil(() => !bubble.state());
  await app.press("id:floating-show");
  await app.waitFor("笔记已保存");
  await app.press("id:pet-timer");
  await app.waitFor("已开始计时");
  await app.press("id:pet-timer");
  await app.waitFor("计时已取消");
  await app.press("id:floating-close");
  await app.waitUntil(() => !bubble.state() && !app.window("maomi-float-pet").state());
});
