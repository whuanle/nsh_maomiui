import { expect, open, test } from "nsh/test";

const fixture = "./feedback.fixture.tsx";
const desktop = { platform: "windows", width: 1080, height: 760 } as const;

test("workbench feedback survives a route change and leaves the navigation usable", async () => {
  const app = await open("../App.tsx", { ...desktop, width: 1280, height: 800, clock: {} });
  await app.press("id:nav-showcase");
  await app.press("id:playground-group");
  await app.type("id:gallery-filter", "浮层与窗口");
  await app.press("role:option[浮层与窗口]");
  await app.press("id:overlay-message");
  await app.press("id:overlay-notify");
  await app.wait(250);
  await app.waitFor("订单已归档");
  expect(app.shows("案例已保存")).toBe(true);
  await app.press("id:nav-overview");
  await app.waitFor("id:overlay-window-case", { state: "gone" });
  expect(app.shows("订单已归档")).toBe(true);
  await app.press("撤销");
  await app.waitFor("已撤销归档");
  await app.waitFor("订单已归档", { state: "gone" });
});

test("messages are centered, stack vertically and update by key without affecting a notification", async () => {
  const app = await open(fixture, desktop);
  await app.press("start");
  await app.press("another");
  await app.press("notify");
  await app.waitFor("three rows");
  const first = app.layout("id:message-task")!;
  const next = app.layout("check again")!;
  const card = app.layout("id:notify-task")!;
  expect(Math.abs(first.x + first.width / 2 - app.layout("start")!.x - app.layout("start")!.width / 2)).toBeLessThan(3);
  expect(next.y).toBeGreaterThan(first.y + first.height);
  expect(card.x).toBeGreaterThan(first.x + first.width);
  await app.press("finish");
  await app.waitFor("saved");
  expect(app.shows("working")).toBe(false);
  await app.hover("id:message-task");
  await app.wait(1300);
  expect(app.shows("saved")).toBe(true);
  await app.hover("start");
  await app.waitFor("saved", { state: "gone" });
  await app.waitFor("actions 0 closed 1");
  expect(app.shows("ready")).toBe(true);
  await app.press("open result");
  await app.waitFor("ready", { state: "gone" });
  await app.waitFor("actions 1 closed 1");
  await app.press("clear");
  await app.waitFor("check again", { state: "gone" });
});

test("a notification can move between corners and close manually", async () => {
  const app = await open(fixture, desktop);
  await app.press("notify");
  await app.press("move");
  await app.waitFor("failed");
  expect(app.shows("ready")).toBe(false);
  const position = app.layout("id:notify-task")!;
  expect(position.x).toBeLessThan(40);
  expect(position.y).toBeGreaterThan(400);
  await app.press("id:notify-close-task");
  await app.waitFor("failed", { state: "gone" });
  expect(app.shows("actions 0 closed 0")).toBe(true);
});

test("reusing an exiting key cancels its old timers and bursts evict the oldest messages", async () => {
  const app = await open(fixture, { ...desktop, clock: {} });
  await app.press("finish");
  await app.press("restart");
  await app.wait(4000);
  expect(app.shows("restarted")).toBe(true);
  expect(app.shows("actions 0 closed 1")).toBe(true);
  await app.press("burst");
  await app.wait(300);
  expect(app.shows("restarted")).toBe(false);
  expect(app.shows("item 1")).toBe(false);
  for (let i = 2; i <= 5; i++) expect(app.shows("item " + i)).toBe(true);
});

test("a child has its own queue and its late Rust callback cannot reach the parent", async () => {
  const app = await open(fixture, desktop);
  await app.press("start");
  await app.press("toggle child");
  await app.press("child message");
  await app.waitFor("child only");
  expect(app.shows("working")).toBe(true);
  await app.press("toggle child");
  await app.waitFor("child only", { state: "gone" });
  await app.press("late event");
  await app.press("toggle child");
  await app.waitFor("child message");
  expect(app.shows("too late")).toBe(false);
  expect(app.shows("working")).toBe(true);
});
