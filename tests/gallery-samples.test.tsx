import { expect, open, test } from "nsh/test";

const viewport = { platform: "windows", width: 920, height: 750 } as const;

test("each carousel slide keeps its palette and emoji across dock layout changes", async () => {
  const app = await open("../cases/experimental-gallery-case.tsx", viewport);
  const value = () => app.texts("id:lab-value")[0];
  const original = value();
  await app.press("id:lab-preset-1");
  await app.press("🐱");
  expect(value()).toContain("🐱   #536bcb");
  await app.press("id:lab-next");
  expect(value()).toContain("2 / 3");
  await app.press("id:lab-page-2");
  await app.press("id:lab-tabs");
  await app.press("id:lab-tab-emoji");
  await app.press("💡");
  expect(value()).toContain("💡   #bf5035");
  await app.press("id:lab-split");
  await app.press("id:lab-page-0");
  expect(value()).toContain("🐱   #536bcb");
  await app.press("id:lab-prev");
  expect(value()).toContain("3 / 3");
  await app.press("id:lab-reset");
  expect(value()).toBe(original);
  await app.setViewport(470, 740);
  await app.waitFor("id:lab-tab-emoji");
  await app.press("id:lab-tab-emoji");
  await app.waitFor("id:lab-emoji");
});

test("the native reader navigates bookmarks, moves its scrollbar and restores the detached selection", async () => {
  const app = await open("../cases/native-gallery-case.tsx", viewport);
  expect(app.shows("id:native-menu") || app.shows("id:native-menu-note")).toBe(true);
  await app.press("id:native-index-2");
  await app.press("id:native-mark");
  await app.press("id:native-end");
  await app.waitFor("100%");
  await app.press("id:native-top");
  await app.waitFor("0%");
  await app.press("id:native-open");
  await app.waitFor("id:native-saved-2");
  if (app.shows("id:native-pop")) {
    await app.press("id:native-pop");
    await app.waitFor("id:native-title");
    await app.waitFor("id:native-detached");
    await app.press("id:native-next");
    await app.press("id:native-close");
    await app.waitFor("id:native-pop");
    expect(app.shows("id:native-title")).toBe(false);
  } else {
    await app.press("id:native-next");
  }
  expect(app.texts("id:native-current")[0]).toContain("4.");
  await app.press("id:native-saved-2");
  await app.press("id:native-mark");
  expect(app.shows("id:native-saved-2")).toBe(false);
  await app.press("id:native-back");
  await app.waitFor("id:native-open");
  await app.press("id:native-reset");
  expect(app.texts("id:native-current")[0]).toContain("1.");
});

test("leaving a gallery page disposes its reader and allows the same window id on return", async () => {
  const app = await open("./gallery-unmount.fixture.tsx", viewport);
  const detached = app.shows("id:native-pop");
  if (detached) {
    await app.press("id:native-pop");
    await app.waitFor("id:native-title");
  }
  await app.press("id:toggle-reader");
  await app.waitUntil(() => !app.shows("id:native-title") && !app.shows("id:native-gallery"));
  await app.press("id:toggle-reader");
  await app.waitFor("id:native-host");
  if (detached) {
    await app.press("id:native-pop");
    await app.waitFor("id:native-title");
    await app.window("gallery-reader").pressClose();
    await app.waitFor("id:native-pop");
  }
});
