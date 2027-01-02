import { expect, open, test } from "nsh/test";
import { formatMediaTime } from "maomi-ui-video";

const start = (reducedMotion = false) => open("./video-overlays.fixture.tsx", { platform: "windows", width: 440, height: 480, reducedMotion });

test("timeline previews without seeking and commits once at the end of the drag", async () => {
  const app = await start();
  await app.hover("id:seek");
  expect(app.texts("id:seek-preview")).toEqual(["0:10"]);
  expect(app.texts("id:now")).toEqual(["0:00 • 0"]);
  // The macOS test host supports a full drag but cannot hold the pointer for inspection.
  try {
    await app.dragAndHold("role:adjustable[Seek]", { x: 180 });
    expect(app.texts("id:now")).toEqual(["0:00 • 0"]);
    expect(app.texts("id:seek-preview")).toEqual(["0:09"]);
    await app.drop();
  } catch (e) {
    if (!(e instanceof Error && e.message.includes("dragAndHold") && e.message.includes("runs headless"))) throw e;
    await app.drag("role:adjustable[Seek]", { x: 180 });
  }
  expect(app.texts("id:now")).toEqual(["0:09 • 1"]);
  await app.press("Live");
  await app.hover("id:seek");
  expect(app.shows("id:seek-preview")).toBe(false);
});

test("time-coded comments follow backward seeks and expire by media time", async () => {
  const app = await start();
  expect(app.texts("id:bullets")).toEqual(["First"]);
  await app.press("Next");
  expect(app.shows("First")).toBe(false);
  expect(app.shows("Second")).toBe(true);
  expect(app.shows("Moving")).toBe(true);
  await app.press("Back");
  expect(app.shows("First") && app.shows("Moving") && !app.shows("Second")).toBe(true);
  await app.wait(180);
  expect(app.shows("First") && app.shows("Moving") && !app.shows("Second")).toBe(true);
});

test("long media clocks and invalid input", () => {
  expect(formatMediaTime(61.9)).toBe("1:01");
  expect(formatMediaTime(3661)).toBe("1:01:01");
  expect(formatMediaTime(Infinity)).toBe("–");
});
