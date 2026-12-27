import { expect, open, test, type App } from "nsh/test";
import { moveItem } from "../src/framework/shell/drag-drop";

const start = () => open("./drag-drop.fixture.tsx", { platform: "windows", width: 450, height: 620 });

function distance(app: App, id: string) {
  const from = app.layout("id:source")!;
  const to = app.layout("id:" + id)!;
  return { x: to.x + to.width / 2 - from.x - from.width / 2,
    y: to.y + to.height / 2 - from.y - from.height / 2 };
}

test("pointer drop reorders items and rejects disabled or incompatible zones", async () => {
  const app = await start();
  await app.drag("id:source", distance(app, "target"));
  await app.waitFor("text:items:BCA");
  expect(app.shows("text:end:move")).toBe(true);
  await app.drag("id:source", distance(app, "off"));
  await app.waitFor("text:end:cancel");
  await app.drag("id:source", distance(app, "bad"));
  await app.waitFor("text:drag:-/-");
  expect(app.shows("text:end:cancel")).toBe(true);
  expect(app.shows("text:items:BCA")).toBe(true);
});

test("keyboard pickup, Tab and Enter work without a pointer", async () => {
  const app = await start();
  await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitFor("text:drag:A/-");
  await app.keyboard.press("tab");
  await app.waitFor("text:drag:A/target");
  await app.keyboard.press("enter");
  await app.waitFor("text:items:BCA");
  expect(app.shows("text:drag:-/-")).toBe(true);
});

test("escape and unmount cancel pickup without committing", async () => {
  const app = await start();
  await app.press("id:source");
  await app.waitFor("text:drag:A/-");
  await app.keyboard.press("escape");
  await app.waitFor("text:end:cancel");
  await app.press("id:source");
  await app.waitFor("text:drag:A/-");
  await app.press("Remove");
  await app.waitFor("text:drag:-/-");
  expect(app.shows("text:items:ABC")).toBe(true);
});

test("drag preview and hover clear on Escape before pointer release", async () => {
  const app = await start();
  try {
    await app.dragAndHold("id:source", distance(app, "target"));
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("`dragAndHold` runs headless")) return;
    throw error;
  }
  await app.waitFor("Moving");
  await app.waitFor("text:drag:A/target");
  await app.keyboard.press("escape");
  await app.drop();
  await app.waitFor("text:end:cancel");
  expect(app.shows("Moving")).toBe(false);
  expect(app.shows("text:items:ABC")).toBe(true);
});

test("native file drops do not start an item drag", async () => {
  const app = await start();
  try {
    await app.dropFiles("id:target", ["file:///tmp/report.csv"]);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("`dropFiles` runs headless")) return;
    throw error;
  }
  await app.waitFor("text:files:file:///tmp/report.csv");
  expect(app.shows("text:end:idle")).toBe(true);
});

test("moveItem copies the array in either direction and rejects an invalid destination", () => {
  const items = ["A", "B", "C"];
  expect(moveItem(items, 2, 0).join("")).toBe("CAB");
  expect(moveItem(items, 0, 2).join("")).toBe("BCA");
  expect(items.join("")).toBe("ABC");
  expect(() => moveItem(items, 1, 3)).toThrow();
});
