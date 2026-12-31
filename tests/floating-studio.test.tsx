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
