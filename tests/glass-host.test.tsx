import { expect, open, test } from "nsh/test";

const sample = () => open("./glass-host.fixture.tsx", { platform: "windows", width: 660, height: 760, reducedMotion: true });

test("panel grip accepts coarse and precise keyboard nudges", async () => {
  const app = await sample();
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  await app.keyboard.press("shift+down");
  expect(app.shows("8 by 1")).toBe(true);
});

test("a live scope update preserves keyboard focus, uncontrolled contents and scroll offset", async () => {
  const app = await sample();
  await app.scroll("id:scroller", 82);
  await app.type("id:entry", "draft!");
  const y = app.layout("id:entry")!.y;
  const fill = () => app.viewStyle("id:entry")!.cornerRadii?.[0];
  const first = fill();
  for (let n = 0; n < 10; n++) {
    await app.keyboard.press("mod+shift+g");
    expect(fill() === first).toBe(n % 2 === 1);
    expect(app.layout("id:entry")!.y).toBe(y);
  }
  await app.keyboard.press("backspace");
  expect(app.value("id:entry")).toBe("draft");
});

test("detached windows retain the source, while session restore uses root and the registered kit scope", async () => {
  const app = await sample();
  const inline = "embedded/inline/false/true/#ffa65c";
  await app.waitFor(inline);
  if (app.shows("Detach")) {
    await app.press("Detach");
    await app.waitFor("native/inline/false/true/#ffa65c");
    await app.press("Finish");
    await app.waitFor(inline);
  }
  await app.press("Override");
  const desktop = app.windowIds().includes("film");
  const prefix = desktop ? "native" : "dialog";
  await app.waitFor(prefix + "/now/true/true/#ffa65c");
  if (desktop) {
    await app.press("Save");
    await app.press("Remove page");
    expect(app.shows(inline)).toBe(false);
    expect(app.shows("native/now/true/true/#ffa65c")).toBe(true);
    await app.press("Finish");
    await app.waitFor("Finish", { state: "gone" });
    await app.press("Restore");
    await app.waitFor("native/now/false/false/#170e34");
  }
  await app.press("Finish");
});

test("dialog, tooltip, menu, notification and draft belong to the assistant, even with a matching notification key", async () => {
  const app = await open("../cases/glass-studio-case.tsx", { platform: "windows", width: 720, height: 880, reducedMotion: true });
  await app.press("id:studio-single");
  await app.press("id:studio-window");
  await app.waitFor("id:assistant-open");
  const desktop = app.windowIds().includes("glass-preview");
  await app.type("id:assistant-draft", "draft");
  await app.hover("id:assistant-menu");
  await app.waitFor("仅控制此窗口");
  if (desktop) await app.press("id:studio-notice");
  await app.press("id:assistant-menu");
  await app.press("id:assistant-notice");
  await app.waitFor("仅此窗口可见");
  expect(app.count("id:notify-preview")).toBe(desktop ? 2 : 1);
  await app.press("id:notify-close-preview >> nth=0");
  if (desktop) {
    await app.waitUntil(() => app.count("id:notify-preview") === 1);
    await app.press("id:notify-close-preview >> nth=0");
  }
  await app.waitFor("id:notify-preview", { state: "gone" });
  const glass = app.viewStyle("id:assistant-draft")?.cornerRadii?.[0];
  for (const enabled of [false, true]) {
    await app.press("id:assistant-menu");
    await app.press("id:assistant-theme");
    expect(app.viewStyle("id:assistant-draft")?.cornerRadii?.[0] === glass).toBe(enabled);
    expect(app.value("id:assistant-draft")).toBe("draft");
    await app.press("id:assistant-open");
    await app.waitFor("id:assistant-dialog");
    expect(app.shows("id:assistant-dialog-glass")).toBe(enabled);
    await app.keyboard.press("escape");
    await app.waitFor("id:assistant-dialog", { state: "gone" });
  }
  if (desktop) await app.window("glass-preview").pressClose();
  else await app.keyboard.press("escape");
  await app.waitFor("id:assistant-open", { state: "gone" });
  await app.press("id:studio-open");
  expect(app.shows("id:studio-dialog-glass")).toBe(false);
}, 30000);

test("the floating album bar shares selection, follows its host and closes independently", async () => {
  const app = await open("../cases/glass-studio-case.tsx", { platform: "windows", width: 710, height: 940, reducedMotion: true });
  await app.press("id:studio-more");
  await app.press("id:studio-palette");
  await app.waitFor("id:palette-next");
  const native = app.windowIds().includes("glass-palette");
  expect(app.shows("id:palette-grip")).toBe(native);
  await app.press("id:palette-next");
  expect(app.accessibility("id:vista-night")?.selected).toBe(true);
  await app.press("id:material-amber");
  await app.press("id:palette-back");
  expect(app.accessibility("id:vista-dawn")?.selected).toBe(true);
  await app.press("id:palette-close");
  await app.waitFor("id:palette-next", { state: "gone" });
  expect(app.shows("id:studio-panel")).toBe(true);
});
