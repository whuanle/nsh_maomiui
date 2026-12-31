import { beforeEach, expect, open, test, type App } from "nsh/test";

let app: App;
let mac: boolean | undefined;

beforeEach(async () => {
  const desktop = { platform: "windows", width: 1280, height: 800 } as const;
  if (mac === undefined) {
    // --target runs the app on the real OS, independent of the test runner.
    const target = await open("./navigation-state.fixture.tsx", desktop);
    mac = target.shows("macos");
    target.dispose();
  }
  app = await open("../App.tsx", desktop);
  await app.press("id:nav-showcase");
});

async function choose(id: string, title: string) {
  await app.press("id:playground-" + id);
  await app.press(title);
}

test("appearance updates the shell, card and control without remounting", async () => {
  await app.type("id:playground-input", "draft-42");
  for (const [label, canvas, card, accent] of [
    ["深色", "#16191fff", "#1f2228ff", "#b8df5aff"],
    ["高对比度", "#000000ff", "#000000ff", "#ffff00ff"],
    ["浅色", "#f4f7fbff", "#ffffffff", "#1d6fd8ff"],
  ]) {
    await choose("appearance", label);
    expect(app.viewStyle("id:app-root")?.backgroundColor).toBe(canvas);
    expect(app.viewStyle("id:app-shell")?.backgroundColor).toBe(canvas);
    expect(app.viewStyle("id:playground-controls")?.backgroundColor).toBe(card);
    expect(app.viewStyle("id:playground-primary")?.backgroundColor).toBe(accent);
    expect(app.value("id:playground-input")).toBe("draft-42");
    expect(app.shows("id:component-showcase")).toBe(true);
  }
});

test("density sizes medium controls, navigation rows and page gutters together", async () => {
  function check(height: number, row: number, gutter: number) {
    for (const id of ["primary", "input", "density"]) {
      expect(app.layout("id:playground-" + id)?.height).toBe(height);
    }
    expect(app.layout("id:nav-showcase")?.height).toBe(row);
    expect(app.layout("id:playground-appearance")!.x - app.layout("id:component-showcase")!.x).toBe(gutter);
  }
  check(32, 40, 16);
  await app.type("id:playground-input", "retained");
  await choose("density", "紧凑");
  check(28, 36, 12);
  await choose("density", "宽松");
  check(36, 44, 24);
  expect(app.value("id:playground-input")).toBe("retained");
});

test("language updates options, formatting and subsequent routes", async () => {
  expect(app.shows("2026年12月21日")).toBe(true);
  await app.press("id:nav-settings");
  expect(app.shows("通知")).toBe(true);
  await app.press("id:nav-showcase");
  await choose("locale", "English");
  await choose("appearance", "Dark");
  expect(app.shows("Component Playground")).toBe(true);
  expect(app.shows("text:/Dec 21, 2026/")).toBe(true);
  await app.press("id:playground-dialog-entry");
  expect(app.shows("Cancel")).toBe(true);
  expect(app.viewStyle("id:playground-dialog-close")?.backgroundColor).toBe("#b8df5aff");
  await app.press("id:playground-dialog-close");
  await app.press("id:nav-settings");
  expect(app.shows("Notifications")).toBe(true);
  await app.press("id:nav-overview");
  expect(app.viewStyle("id:overview-page")?.backgroundColor).toBe("#16191fff");
});

test("showcase exposes disabled, loading, error, motion, RTL and native tooltip examples", async () => {
  for (const id of ["disabled", "loading"]) {
    await expect(app.press("id:playground-" + id)).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  }
  expect(app.shows("请输入有效邮箱")).toBe(true);
  await app.type("id:playground-error", "example.com");
  expect(app.shows("请输入有效邮箱")).toBe(false);
  expect(app.layout("id:playground-spacer")!.width).toBeGreaterThan(0);
  for (const id of ["avatar", "icon", "badge", "rtl"]) {
    expect(app.shows("id:playground-" + id)).toBe(true);
  }
  await app.press("id:playground-reduced-motion");
  if (mac) {
    // NSH tooltips on AppKit follow only the pointer. Verify keyboard focus
    // independently by activating the trigger before checking pointer display.
    await app.type("id:playground-input", "f");
    for (let i = 0; i < 5; i++) await app.keyboard.press("shift+tab");
    expect(app.shows("显示操作提示")).toBe(false);
    await app.keyboard.press("enter");
    await app.waitFor("id:playground-dialog-close");
    await app.press("id:playground-dialog-close");
    await app.hover("id:playground-primary");
    await app.waitFor("显示操作提示");
  } else {
    for (let i = 0; i < 20 && !app.shows("显示操作提示"); i++) await app.keyboard.press("tab");
  }
  expect(app.shows("显示操作提示")).toBe(true);
  await app.keyboard.press("escape");
  // Native tooltips leave Escape to the app.
  expect(app.shows("显示操作提示")).toBe(true);
  await app.keyboard.press("tab");
  if (mac) {
    expect(app.shows("显示操作提示")).toBe(true);
    await app.hover("id:playground-input");
  }
  await app.waitFor("显示操作提示", { state: "gone" });
  await app.hover("id:playground-primary");
  await app.waitFor("显示操作提示");
});

test("keyboard focus returns to the density trigger after applying a new size", async () => {
  if (mac) {
    // Clicking a Select on AppKit does not establish keyboard focus.
    // Menu, back, jump, sidebar toggle, sidebar, appearance, density.
    for (let i = 0; i < 7; i++) await app.keyboard.press("tab");
    await app.keyboard.press("space");
    await app.waitFor("紧凑");
    await app.keyboard.press("up");
    await app.keyboard.press("enter");
    await app.waitFor("宽松", { state: "gone" });
  } else {
    await choose("density", "紧凑");
  }
  expect(app.layout("id:playground-density")?.height).toBe(28);
  await app.keyboard.press("space");
  expect(app.shows("宽松")).toBe(true);
  await app.keyboard.press("escape");
  expect(app.shows("宽松")).toBe(false);
});
