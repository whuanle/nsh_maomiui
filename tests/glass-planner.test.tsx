import { expect, open, test, type App } from "nsh/test";

const path = "../apps/glass-studio/App.tsx";
const key = "maomi.glass.planner.v1";
const initial = new Date(2027, 0, 2, 12).getTime();
function workspace(time = initial, storage?: Record<string, string>) {
  return open(path, { width: 1080, height: 796, platform: "macos", reducedMotion: true, clock: { time }, storage });
}
async function add(app: App, title: string, source = "task-new") {
  await app.press("id:" + source);
  expect(app.enabled("id:task-save")).toBe(false);
  await app.type("id:task-title", title);
  await app.press("id:task-duration-5");
  await app.press("id:task-save");
}

test("the list, calendar and focus timer use the same tasks and retain their state across routes", async () => {
  const app = await workspace();
  await app.press("id:nav-tasks");
  await add(app, "整理照片");
  await add(app, "起草提案");
  await app.type("id:task-search", "提案");
  expect(app.shows("整理照片")).toBe(false);
  await app.press("id:tasks-check-2");
  await app.press("id:filter-open");
  await app.press("id:clear-filters");
  await app.press("id:filter-done");
  expect(app.shows("起草提案")).toBe(true);
  await app.press("id:nav-calendar");
  expect(app.texts("id:agenda-plan")).toEqual(["2 项任务   ·   待办预计 5 分钟"]);
  await app.press("id:agenda-start-1");
  expect(app.value("id:focus-task")).toBe("整理照片");
  await app.press("id:nav-tasks");
  expect(app.accessibility("id:filter-done")?.selected).toBe(true);
  await app.clock!.fastForward(61_000);
  await app.press("id:active-focus");
  await app.press("id:focus-toggle");
  const paused = app.texts("id:focus-time");
  await app.press("id:nav-history");
  await app.clock!.fastForward(90_000);
  await app.press("id:nav-home");
  expect(app.texts("id:focus-time")).toEqual(paused);
  await app.press("id:focus-toggle");
  await app.clock!.fastForward(300_000);
  await app.waitFor("已记录");
  await app.press("id:focus-complete");
  await app.press("id:nav-history");
  expect(app.texts("id:day-total")).toEqual(["1 次   ·   5 分钟"]);
  await app.press("id:history-day-5");
  expect(app.texts("id:day-total")).toEqual(["0 次   ·   0 秒"]);
  await app.press("id:nav-tasks");
  expect(app.accessibility("id:tasks-check-1")?.checked).toBe("true");
});

test("date changes, editing, canceled deletion, narrow sidebar and saved state", async () => {
  const app = await workspace();
  await app.press("id:sidebar-toggle");
  expect(app.accessibility("id:sidebar-toggle")?.expanded).toBe(false);
  await app.setViewport(560, 600);
  await app.press("id:nav-calendar");
  await app.press("id:day-next");
  await add(app, "明天的计划", "calendar-new");
  await app.press("id:calendar-today");
  expect(app.shows("明天的计划")).toBe(false);
  await app.press("id:nav-tasks");
  await app.press("id:tasks-edit-1");
  await app.clear("id:task-title");
  await app.type("id:task-title", "写周报");
  await app.press("id:task-delete");
  await app.press("id:keep-task");
  await app.press("id:task-save");
  await app.wait(20);
  const reopened = await workspace(initial, app.storage());
  await reopened.press("id:nav-calendar");
  await reopened.press("id:day-next");
  expect(reopened.shows("写周报")).toBe(true);
  await reopened.press("id:agenda-edit-1");
  await reopened.press("id:task-delete");
  await reopened.press("id:delete-confirm");
  await reopened.press("id:nav-tasks");
  expect(reopened.shows("id:first-task")).toBe(true);
});

test("a restored deadline crossing midnight records once on its end date", async () => {
  const time = new Date(2027, 0, 2, 23, 59).getTime();
  const app = await workspace(time);
  await app.type("id:focus-task", "跨天");
  await app.press("id:scene-night");
  await app.press("id:duration-5");
  await app.press("id:focus-toggle");
  await app.wait(100);
  const active = await workspace(time + 120_000, app.storage());
  expect(active.accessibility("id:scene-night")?.selected).toBe(true);
  expect(active.texts("id:focus-time")).toEqual(["03:00"]);
  await active.clock!.fastForward(240_000);
  await active.wait(100);
  const done = await workspace(time + 420_000, active.storage());
  await done.press("id:nav-history");
  expect(done.texts("id:day-total")).toEqual(["1 次   ·   5 分钟"]);
  expect(done.shows("跨天")).toBe(true);
  await done.press("id:history-day-5");
  expect(done.texts("id:day-total")).toEqual(["0 次   ·   0 秒"]);
  expect(JSON.parse(done.storage()[key]).value.history.length).toBe(1);
});

test("switching tasks asks first, early finish counts elapsed time and reset adds no record", async () => {
  const app = await workspace();
  await app.press("id:nav-tasks");
  await add(app, "阅读");
  await add(app, "校对");
  await app.press("id:tasks-start-1");
  await app.clock!.fastForward(20_000);
  await app.press("id:nav-tasks");
  await app.press("id:tasks-start-2");
  await app.press("取消");
  await app.press("id:tasks-start-2");
  await app.press("结束并切换");
  expect(app.value("id:focus-task")).toBe("校对");
  await app.clock!.fastForward(12_000);
  await app.press("id:focus-finish");
  await app.press("id:focus-reset");
  await app.press("id:nav-history");
  expect(app.texts("id:day-total")).toEqual(["2 次   ·   32 秒"]);
});
