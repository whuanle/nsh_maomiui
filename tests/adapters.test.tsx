import { expect, open, test } from "nsh/test";
import * as platformAdapters from "../src/framework/platform";

const entry = "../cases/adapters-case.tsx";
const fixture = "./adapters.fixture.tsx";
const desktop = { platform: "windows", width: 1100, height: 760 } as const;

test("Editor controls the text, selection, read-only state and diff statistics", async () => {
  const app = await open(entry, desktop);
  const editor = "id:adapter-editor";
  expect(app.shows("label:草稿")).toBe(true);
  const draft = "Maomi UI 1234567890";
  await app.type(editor, draft);
  await app.waitFor("行，列 · 1, " + (draft.length + 1));
  expect(app.value(editor)).toBe(draft);
  expect(app.accessibility("id:adapter-diff")?.name).toContain("+1  −1");
  await app.press("id:editor-lock");
  // Headless rejects the edit up front. Windows and Web ignore the keystroke.
  try {
    await app.type(editor, "x");
  } catch (error) {
    if (!(error instanceof Error && error.message.includes("is not editable"))) throw error;
  }
  expect(app.value(editor)).toBe(draft);
  await app.press("id:editor-reset");
  await app.waitFor("与原稿比较  +0  −0");
  expect(app.value(editor)).toBe("Maomi");
  await app.press("id:editor-lock");
  await app.type(editor, "new");
  expect(app.value(editor)).toContain("new");
  await app.press("id:editor-reset");
  expect(app.value(editor)).toBe("Maomi");
});

test("Editor restores the parent value when a proposed edit is rejected", async () => {
  const app = await open(fixture, desktop);
  await app.type("id:veto", "x");
  await app.waitFor("text:/Proposal .*x/");
  expect(app.value("id:veto")).toBe("saved");
  await app.type("id:veto", "y");
  await app.waitFor("text:/Proposal .*y/");
  expect(app.value("id:veto")).toBe("saved");
});

test("TextView updates Markdown and reports a local anchor without opening a URL", async () => {
  const app = await open(entry, desktop);
  await app.type("id:adapter-editor", "abc");
  await app.waitFor("草稿长度 3 · 查看原稿");
  await app.press("查看原稿");
  await app.waitFor("原稿 · Maomi");
});

test("Plot replaces its marks with localized loading and empty states then restores the summary", async () => {
  const app = await open(entry, desktop);
  const plot = () => app.accessibility("id:adapter-plot");
  const summary = "订单数 · A · 12, B · 18";
  expect(plot()?.name).toBe(summary);
  await app.press("id:plot-loading");
  expect(plot()?.busy).toBe(true);
  expect(plot()?.name).toBe("加载中…");
  await app.press("id:plot-empty");
  expect(plot()?.busy).toBe(true);
  await app.press("id:plot-loading");
  expect(plot()?.name).toBe("暂无图表数据");
  expect(app.shows("A")).toBe(false);
  await app.press("id:plot-empty");
  expect(plot()?.name).toBe(summary);
  await app.waitFor("A");
  await app.waitFor("B");
});

test("Plot exposes its active row and clears it when the pointer leaves", async () => {
  const app = await open(entry, desktop);
  await app.hover("id:adapter-plot");
  const row = app.accessibility("id:adapter-plot")?.value;
  expect(row === "A · 12" || row === "B · 18").toBe(true);
  await app.hover("id:plot-loading");
  expect(app.accessibility("id:adapter-plot")?.value ?? null).toBe(null);
});

test("Canvas fallback retains the accessible summary and ColorPicker controls its swatches", async () => {
  const app = await open(entry, desktop);
  expect(app.shows("id:canvas-progress")).toBe(false);
  await app.press("id:canvas-toggle");
  expect(app.accessibility("id:canvas-progress")?.name).toBe("已完成 75%");
  await app.press("id:canvas-toggle");
  await app.waitFor("id:canvas-text");
  expect(app.shows("id:canvas-progress")).toBe(false);
  await app.press("id:swatch-be123c");
  await app.waitFor("标记色 · #be123c");
  expect(app.accessibility("id:swatch-be123c")?.selected).toBe(true);
  expect(app.accessibility("id:swatch-0284c7")?.selected).toBe(false);
});

test("PlatformGate probes without opening a page and disposes failed and disabled resources once", async () => {
  const app = await open(fixture, desktop);
  const web = app.shows("web/web");
  const mac = app.shows("macos/macos");
  expect(web || mac || app.shows("windows/windows") || app.shows("linux/linux")).toBe(true);
  expect(app.shows(web ? "desktop false/false/false" : mac ? "desktop true/false/true" : "desktop true/true/true")).toBe(true);
  await app.waitFor("text:/WebView (allowed|denied)/");
  expect(app.shows("Static summary")).toBe(true);
  await app.press("Enable");
  await app.press("Enable");
  await app.waitFor("Disposed 1");
  await app.press("Enable");
  await app.press("Previous error");
  await app.press("Current error");
  await app.waitFor("Disposed 2");
  expect(app.shows("Static summary")).toBe(true);
  await app.press("Replace");
  await app.waitFor("Current error");
  await app.press("Replace");
  await app.waitFor("Disposed 3");
  await app.press("Previous error");
  expect(app.shows("Current error")).toBe(true);
  await app.press("Switch source");
  await app.waitFor("Disposed 4");
  await app.press("Previous error");
  expect(app.shows("New error")).toBe(true);
});

test("the default platform entry excludes optional views and their probes", () => {
  for (const name of ["WebView", "Terminal", "Video", "Shader", "shadersAvailable", "canMountWebView", "canMountTerminal", "canMountVideo", "canMountShader"]) {
    expect(name in platformAdapters).toBe(false);
  }
});

test("canMount keeps synchronous checks synchronous and treats probe errors as unavailable", async () => {
  const { canMount } = platformAdapters;
  const builtIn: boolean = canMount("Canvas");
  const custom: boolean = canMount(() => true);
  expect(typeof builtIn).toBe("boolean");
  expect(custom).toBe(true);
  expect(canMount(() => false)).toBe(false);
  expect(canMount(() => { throw new Error("missing backend"); })).toBe(false);
  expect(await canMount(() => Promise.reject(new Error("unavailable")))).toBe(false);
});

test("PlatformGate skips disabled probes, handles errors and ignores stale results", async () => {
  const app = await open("./adapters-probe.fixture.tsx", desktop);
  await app.waitFor("Sync fallback");
  await app.waitFor("Async fallback");
  expect(app.shows("Disabled")).toBe(true);
  expect(app.shows("Probes 0 mounts 0 disposals 0")).toBe(true);
  await app.press("Toggle");
  await app.waitFor("Checking");
  await app.press("Toggle");
  await app.waitFor("Disabled");
  await app.press("Toggle");
  await app.waitFor("Probes 2 mounts 0 disposals 0");
  await app.press("Resolve oldest");
  expect(app.shows("Checking")).toBe(true);
  expect(app.shows("Probes 2 mounts 0 disposals 0")).toBe(true);
  await app.press("Resolve oldest");
  await app.waitFor("Mounted");
  await app.press("Toggle");
  await app.waitFor("Probes 2 mounts 1 disposals 1");
});

test("NavStack pushes a page and reports the routes again after pop", async () => {
  const app = await open(fixture, desktop);
  await app.press("Details");
  await app.waitFor("Route Home/Detail");
  await app.press("Back");
  await app.waitFor("Route Home");
  expect(app.shows("Details")).toBe(true);
});

test("Experimental native views render a session, panel and recent item and report carousel changes", async () => {
  const app = await open("./native-adapters.fixture.tsx", desktop);
  expect(app.shows("Session text")).toBe(true);
  expect(app.shows("Pane Readme")).toBe(true);
  await app.waitFor("Recent 🐱");
  await app.press("Next");
  await app.waitFor("Page 2");
});

test("Terminal writes to and reads from a local buffer without launching a process", async () => {
  const app = await open("./native-adapters.fixture.tsx", desktop);
  await app.press("Write");
  await app.press("Read");
  await app.waitFor("Buffer local log");
});
