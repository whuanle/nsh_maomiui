import { open, test, expect } from "nsh/test";

test("long responses stay anchored while reading and recover after resize", async () => {
  const app = await open("./Long.fixture.tsx", { width: 760, height: 780 });
  await app.waitFor("第 120 轮监控");
  const start = Date.now();
  await app.press("id:more");
  await app.scroll("id:chat-timeline", -820);
  await app.waitFor("回到最新 ↓");
  for (let i = 0; i < 12; i++) await app.scroll("id:chat-timeline", -160);
  await app.wait(1550);
  expect(app.shows("回到最新 ↓")).toBe(true);
  await app.setColorScheme("dark");
  await app.setViewport(560, 690);
  await app.press("回到最新 ↓");
  await app.waitUntil(() => !app.shows("回到最新 ↓"));
  await app.waitFor("已核验 120 轮");
  console.log("LONG 120 turns, 40 chunks, 13 scrolls, 1 resize", Date.now() - start);
}, 30000);
