import { expect, open } from "nsh/test";
import type { Finish, Scenario } from "./glass-scene";

export async function measure(entry: string, finish: Finish, scenario: Scenario, screenshot?: string) {
  const app = await open(entry, { width: 1024, height: 720, reducedMotion: false });
  if (app.shows("id:unsupported")) {
    console.log("GLASS_SKIP");
    return;
  }
  const optical = finish === "lens" || finish === "adaptive";
  const actual = optical && app.shows("id:main-frosted") ? "frosted" : finish;
  await app.waitFor("id:main-" + actual);
  if (scenario === "windows") {
    await app.waitFor("id:aux-" + actual);
    expect(app.window("aux").state()?.visible).toBe(true);
  }
  if (scenario === "dialogs") {
    await app.press("id:open-1");
    await app.press("id:open-2");
    await app.waitFor("id:layer-2");
  }
  await app.wait(1350);
  if (actual === "lens" || actual === "adaptive") {
    expect(app.shows("id:glass-lens")).toBe(true);
    expect(app.shows("id:glass-lens-fill")).toBe(actual === "adaptive" && ["windows", "cards", "list"].includes(scenario));
  }
  if (screenshot && scenario === "dialogs") await app.screenshot(screenshot);
  if (scenario === "dialogs") {
    await app.press("id:back-2");
    await app.press("id:back-1");
    await app.waitFor("id:layer-1", { state: "gone" });
    await app.wait(1100);
  }
  await app.press("id:arm");
  const start = Date.now();
  console.log("GLASS_BEGIN", actual);
  if (scenario === "drag") {
    for (let i = 0; i < 10; ++i) {
      const direction = i % 2 ? -1 : 1;
      await app.drag("id:bench-grip", { x: 220 * direction, y: 80 * direction });
      await app.waitFor("id:drag-" + (i + 1));
    }
  } else if (scenario === "dialogs") {
    for (let i = 0; i < 5; ++i) {
      await app.press("id:open-1");
      await app.press("id:open-2");
      await app.waitFor("id:layer-2");
      await app.press("id:back-2");
      await app.press("id:back-1");
      await app.waitFor("id:layer-1", { state: "gone" });
    }
  } else if (scenario === "list") {
    for (let i = 0; i < 8; ++i) await app.scroll("id:readings", 700);
    await app.waitFor("id:scrolled");
  } else {
    await app.press("id:stream");
    await app.waitFor("id:main-tick-70", { timeout: 18000 });
    if (scenario === "windows") await app.waitFor("id:aux-tick-70");
  }
  console.log("GLASS_END", Date.now() - start);
  await app.wait(350);
  await app.press("id:report");
  if (screenshot && scenario !== "dialogs") await app.screenshot(screenshot);
  await app.wait(850);
}
