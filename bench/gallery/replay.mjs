// Exercise the Gallery's real CopyButton with NSH's in-memory test clipboard. Native
// hosts only read the displayed editor value and replay the captured sources.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { descriptor } from "../../scripts/gallery/catalog.mjs";
import { stylesheet } from "../../scripts/gallery/styles.mjs";
import { exampleText } from "../../src/workbench/pages/galleryExample.ts";
import { launcher } from "../../scripts/gallery-examples.mjs";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const target = { darwin: "macos", win32: "windows", linux: "linux" }[process.platform];
assert.ok(target, "Run on a desktop NSH host");
const samples = [
  { group: "dialogDemo", query: "弹窗", component: "Dialog", files: ["cases/dialog-gallery.tsx"] },
  { group: "buttons", query: "Button", component: "Button",
    files: ["src/workbench/pages/ControlExamples.tsx"],
    support: ["src/workbench/application/ApplicationI18n.tsx"] },
  { group: "Icon", query: "图标", component: "Icon", section: "IconRotation",
    entry: { name: "IconRotationExample" }, files: ["cases/gallery/Icon.tsx"] },
  { group: "CarouselPaginationItem", query: "轮播页码", component: "CarouselPaginationItem",
    files: ["cases/gallery/CarouselPaginationItem.tsx"] },
  { group: "kits", query: "ToolLauncher", component: "ToolLauncher", files: ["cases/kits.tsx"] },
  { group: "ComboPlot", query: "组合图", component: "ComboPlot", files: ["cases/gallery/ComboPlot.tsx"] },
  { group: "WaterfallPlot", query: "瀑布图", component: "WaterfallPlot", files: ["cases/gallery/WaterfallPlot.tsx"] },
  { group: "SunburstPlot", query: "旭日图", component: "SunburstPlot", files: ["cases/gallery/SunburstPlot.tsx"] },
  { group: "MindMapPlot", query: "思维导图", component: "MindMapPlot", files: ["cases/gallery/MindMapPlot.tsx"] },
  { group: "PlotAppearScope", query: "入场动效", component: "PlotAppearScope", files: ["cases/gallery/PlotAppearScope.tsx"] },
  { group: "explorer", query: "专业图表与联动分析", menu: true, component: "ComboPlot",
    entry: { name: "ComboPlotExample" }, files: ["cases/plot-explorer.tsx"] },
  { group: "desktopStudio", query: "TransferItem", component: "TransferItem",
    section: "Transfers", entry: { name: "Transfers", props: " visible" },
    files: ["cases/desktop-studio.tsx", "cases/desktop-tools.tsx"] },
  { group: "editorStudio", query: "富文本", component: "RichEditor", files: [
    "cases/editor-studio.tsx", "apps/editor-studio/Documents.ts", "apps/editor-studio/Note.tsx",
    "apps/editor-studio/Source.tsx", "apps/editor-studio/FindBar.tsx", "apps/editor-studio/Tools.tsx",
  ] },
];
for (const sample of samples) {
  sample.files = sample.files.flatMap(file => file.endsWith(".tsx") ? [file, file.slice(0, -4) + ".css"] : [file]);
}
const groups = process.argv.slice(2);
for (const group of groups) assert.ok(samples.some(sample => sample.group === group), "Unknown example " + group);
const output = join(repo, "output");
mkdirSync(output, { recursive: true });
const dir = mkdtempSync(join(output, "gallery-copy-"));
const read = file => readFileSync(file, "utf8");
const lf = text => text.replaceAll("\r\n", "\n");
const unix = path => path.replaceAll("\\", "/");
const manifest = JSON.parse(read(join(repo, "nsh.json")));
const report = {
  started: new Date().toISOString(), target, architecture: process.arch,
  nsh: spawnSync("nsh", ["--version"], { encoding: "utf8" }).stdout.trim(),
  clipboard: "NSH test engine only", samples: [],
  stages: ["Gallery.tsx copy", "native Gallery.tsx comparison", "nsh check", "nsh build --release", "native App.tsx replay"],
};
console.log(dir);

function run(cwd, label, args, input) {
  const result = spawnSync("nsh", args, { cwd, input, encoding: "utf8", timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
  if (result.error) throw result.error;
  const log = result.stdout + result.stderr;
  // Keep diagnostics and interaction results. The captured TSX is saved once under each project.
  const trace = log.split("\n").filter(line => !line.includes("GALLERY_CHUNK ")).join("\n");
  writeFileSync(join(dir, label + ".log"), trace);
  assert.equal(result.status, 0, label + "\n" + trace.slice(0, 1000));
  console.log("✓ " + label);
  return log;
}

// The same interactions run in Gallery.tsx and again in the copied App.tsx, with
// no demo imports or injected state from this harness.
async function interact(group, screenshot) {
  const press = id => app.press("id:" + id);
  const requireText = async (id, fragment) =>
    app.waitUntil(() => app.texts("id:" + id).join("").includes(fragment));
  async function picture() {
    if (screenshot) { await app.wait(220); await app.screenshot(screenshot); }
  }
  if (group === "dialogDemo") {
    await press("demo-open");
    await app.press("text:确认");
    await requireText("demo-event", "· confirm");
    await press("demo-open");
    await app.press("text:取消");
    await requireText("demo-event", "· cancelPress");
    await press("demo-glass");
    await press("demo-open");
    await app.waitFor("id:demo-dialog-glass");
    await picture();
    await app.keyboard.press("escape");
    await app.waitFor("id:demo-dialog-glass", { state: "gone" });
    await app.waitUntil(() => app.texts("id:demo-event").includes("onOpenChange · cancel"));
    console.log("GALLERY_EVENT Dialog confirm, cancel, glass, Escape");
  } else if (group === "buttons") {
    await press("button-primary-outlined");
    await requireText("button-selection", "primary · outlined");
    await press("button-pink-dashed");
    await requireText("button-selection", "pink · dashed");
    await picture();
    console.log("GALLERY_EVENT Button primary outlined -> pink dashed");
  } else if (group === "Icon") {
    await press("icon-rotate");
    await requireText("icon-angle", "90°");
    await press("icon-rotate");
    await requireText("icon-angle", "180°");
    await picture();
    console.log("GALLERY_EVENT Icon rotation 90 -> 180");
  } else if (group === "CarouselPaginationItem") {
    await requireText("slide-index", "1 / 3");
    await press("page-2");
    await requireText("slide-index", "3 / 3");
    await press("page-1");
    await requireText("slide-index", "2 / 3");
    await picture();
    console.log("GALLERY_EVENT CarouselPaginationItem 1 -> 3 -> 2");
  } else if (group === "kits") {
    await press("tools-item-upper");
    await app.waitFor("  HELLO, MAOMI!  ");
    await app.type("id:tools-search", "trim");
    await app.waitFor("id:tools-item-upper", { state: "gone" });
    await press("tools-item-trim");
    await app.waitFor("Hello, Maomi!");
    await press("inspect");
    await app.waitFor("id:details-glass");
    await picture();
    await press("close-result");
    await app.waitFor("id:details-glass", { state: "gone" });
    if (app.value("id:source") !== "  Hello, Maomi!  ") throw Error("Tool changed the source");
    console.log("GALLERY_EVENT ToolLauncher uppercase, trim, glass result");
  } else if (group === "ComboPlot") {
    const total = () => app.texts("id:combo-orders").join("");
    const initial = total();
    await press("combo-stack");
    await app.drag("id:combo-orders-chart", { x: 180 });
    await app.waitUntil(() => app.enabled("id:combo-clear") && total() !== initial);
    await picture();
    await press("combo-clear");
    await app.waitUntil(() => total() === initial);
    console.log("GALLERY_EVENT ComboPlot stack, brush, clear");
  } else if (group === "WaterfallPlot") {
    await press("stock-returns");
    await app.waitFor("期末 · 41");
    await picture();
    await press("stock-returns");
    await app.waitFor("期末 · 53");
    console.log("GALLERY_EVENT WaterfallPlot returns off and back on");
  } else if (group === "SunburstPlot") {
    await press("budget-rd");
    await app.waitUntil(() => app.texts("id:budget-current").join("") === "研发");
    await picture();
    await press("budget-all");
    await app.waitUntil(() => !app.enabled("id:budget-all"));
    console.log("GALLERY_EVENT SunburstPlot drill down and back");
  } else if (group === "MindMapPlot") {
    await press("tree-collapse");
    await app.waitFor("已折叠 · 3");
    await picture();
    await press("tree-restore");
    await app.waitFor("已折叠 · 0");
    console.log("GALLERY_EVENT MindMapPlot collapse and expand");
  } else if (group === "PlotAppearScope") {
    await press("scope-visible");
    await app.waitFor("id:scope-bars", { state: "gone" });
    await press("scope-visible");
    await app.waitFor("id:scope-bars");
    await press("scope-replay");
    await requireText("scope-generation", "2");
    await picture();
    console.log("GALLERY_EVENT PlotAppearScope hide, restore, replay");
  } else if (group === "explorer") {
    const gallery = app.shows("id:playground-search");
    if (gallery) await requireText("plot-volume", "1,115");
    await press("plot-legend-speed");
    await press("plot-stack");
    await app.drag("id:plot-combo", { x: 170 });
    if (!gallery) {
      if (app.accessibility("id:plot-legend-speed")?.pressed !== "false" || app.accessibility("id:plot-stack")?.pressed !== "false") throw Error("Chart toggles lost");
      await picture();
      console.log("GALLERY_EVENT ComboPlot hide, stack, brush");
      return;
    }
    await app.waitUntil(() => app.enabled("id:plot-brush-zoom"));
    await press("plot-brush-zoom");
    if (!app.enabled("id:plot-brush-reset")) throw Error("No active chart interval");
    await press("plot-area-north");
    await requireText("plot-volume", "北区");
    await picture();
    await press("plot-explore-reset");
    await requireText("plot-volume", "1,115");
    console.log("GALLERY_EVENT ComboPlot hide, stack, brush, zoom, drill down, reset");
  } else if (group === "desktopStudio") {
    await press("transfer-samples");
    await press("transfer-1-pause");
    await requireText("transfer-1-status", "已暂停");
    await press("transfer-network");
    await app.waitFor("传输失败");
    if (app.enabled("id:transfer-retry")) throw Error("Retry should wait for reconnection");
    await press("transfer-network");
    await press("transfer-retry");
    await requireText("transfer-1-status", "已暂停");
    await press("transfer-1-resume");
    await press("transfer-collapse");
    await app.waitFor("已完成 3 / 3", { timeout: 16000 });
    await press("transfer-collapse");
    await press("transfer-1-check");
    await press("transfer-remove");
    await requireText("transfer-summary", "2 / 2");
    await press("transfer-undo");
    await requireText("transfer-summary", "3 / 3");
    if (!app.shows("id:playground-search")) {
      await picture();
      console.log("GALLERY_EVENT TransferItem pause, retry failed, resume, collapse, remove, undo");
      return;
    }
    const motion = "id:playground-reduced-motion";
    const gallery = app.shows(motion);
    if (gallery && app.accessibility(motion)?.checked !== "true") await app.press(motion);
    if (gallery && app.accessibility(motion)?.checked !== "true") throw Error("Reduced motion not enabled");
    await press("desktop-tab-2");
    await app.type("id:effect-search", "battery");
    await press("play-battery");
    await requireText("effect-battery", "88%");
    if (gallery && app.shows("id:playing-battery")) throw Error("Reduced motion must skip playback");
    await press("reset-battery");
    await requireText("effect-battery", "36%");
    await press("play-battery");
    await requireText("effect-battery", "88%");
    await picture();
    console.log("GALLERY_EVENT TransferItem pause, retry failed, resume, collapse, remove, undo, battery 88/36/88");
  } else if (group === "editorStudio") {
    await app.waitFor("id:studio-code");
    await press("studio-rich");
    await app.type("id:studio-note", "山谷笔记");
    await app.keyboard.press("mod+a");
    await press("studio-bold");
    await press("studio-heading");
    // A heading creates a trailing paragraph. Check the toolbar with the caret
    // in the heading, not with a selection spanning two different block types.
    await app.keyboard.press("left");
    const style = () => app.spanStyle("id:studio-note >> text:山谷笔记");
    if (style().fontWeight !== 700 || style().fontSize !== 24) throw Error("Heading style missing");
    if (app.accessibility("id:studio-heading")?.pressed !== "true") throw Error("Heading missing");
    await picture();
    await press("studio-undo");
    if (app.accessibility("id:studio-heading")?.pressed !== "false" || style().fontSize !== 16) throw Error("Undo failed");
    await press("studio-redo");
    if (app.accessibility("id:studio-heading")?.pressed !== "true" || style().fontSize !== 24) throw Error("Redo failed");
    console.log("GALLERY_EVENT RichEditor source -> rich, bold, heading, undo, redo");
  }
}

async function browse(sample, screenshot, capture) {
  await app.setViewport(1280, 940);
  await app.waitFor("id:playground-search");
  await app.type("id:playground-search", sample.query);
  await app.press(sample.menu ? "id:gallery-nav-" + sample.group : "id:playground-match-" + sample.component);
  await app.waitUntil(() => app.accessibility("id:gallery-nav-" + sample.group)?.selected === true);
  await interact(sample.group, screenshot ? screenshot + "-live.png" : "");
  if (sample.group === "desktopStudio") {
    if (!screenshot) await capture();
    await app.press("id:desktop-tab-0");
  }
  const section = "id:gallery-code-" + (sample.section ?? sample.component);
  await app.press(app.shows(section) ? section : "id:gallery-code");
  await app.waitFor("id:gallery-source");
  await app.waitUntil(() => app.value("id:gallery-source")?.includes(sample.component) === true);
  let previous = "";
  if (app.count("id:gallery-tabs >> role:tab") !== (sample.files.length > 1 ? sample.files.length : 0)) throw Error("Unexpected tabs for " + sample.group);
  for (const file of sample.files) {
    const label = file.split("/").pop();
    if (app.texts("id:gallery-file").join("") !== label) {
      await app.press("id:gallery-tabs >> role:tab[" + label + "]");
    }
    await app.waitUntil(() => app.texts("id:gallery-file").join("") === label
      && !!app.value("id:gallery-source") && app.value("id:gallery-source") !== previous);
    const shown = app.value("id:gallery-source");
    const text = await capture(shown);
    if (screenshot && !previous) {
      await app.wait(160);
      await app.screenshot(screenshot + "-code.png");
    }
    const data = Buffer.from(text).toString("base64");
    for (let i = 0; i < data.length; i += 600) {
      console.log("GALLERY_CHUNK " + file + " " + i + " " + data.slice(i, i + 600));
    }
    previous = shown;
  }
}

// This function is serialized ONLY into a test without --target. A native
// process is never asked to read from or write to the system clipboard.
async function copy(shown) {
  if (shown === undefined) {
    await app.press("id:copy-battery");
    await app.waitUntil(() => app.clipboard()?.includes("DesktopGauge"));
    console.log("GALLERY_CARD " + Buffer.from(app.clipboard()).toString("base64"));
    return;
  }
  await app.press("id:gallery-copy");
  await app.waitUntil(() => !!app.clipboard() && app.clipboard().replaceAll("\r\n", "\n") === shown);
  await app.waitUntil(() => /已请求复制|已复制|Copy requested|Copied/.test(app.texts("id:gallery-copy").join("")));
  console.log("GALLERY_COPY_RESULT", app.texts("id:gallery-copy"));
  return app.clipboard();
}

function capture(sample, native) {
  const name = sample.group + (native ? "-native" : "-clipboard");
  const screenshot = native ? unix(relative(repo, join(dir, sample.group))) : "";
  const steps = interact.toString() + "\n" + browse.toString() + "\nawait browse(" +
    JSON.stringify(sample) + ", " + JSON.stringify(screenshot) + ", " + (native ? "shown => shown" : copy.toString()) + ");";
  const args = ["test", "--offline", ...(native ? ["--target", target, "--headless"] : []), "Gallery.tsx"];
  if (native) assert.ok(!steps.includes("app.clipboard") && !steps.includes("id:gallery-copy") && !steps.includes("id:copy-battery"));
  const log = run(repo, name, args, steps);
  const chunks = new Map();
  for (const [, path, offset, part] of log.matchAll(/GALLERY_CHUNK (\S+) (\d+) ([A-Za-z0-9+/=]+)/g)) {
    const prefix = chunks.get(path) ?? "";
    assert.equal(prefix.length, Number(offset), name + " incomplete capture " + path);
    chunks.set(path, prefix + part);
  }
  assert.deepEqual([...chunks.keys()], sample.files);
  const files = new Map([...chunks].map(([file, data]) => [file, Buffer.from(data, "base64").toString("utf8")]));
  const card = log.match(/GALLERY_CARD ([A-Za-z0-9+/=]+)/)?.[1];
  return { files, card: card && Buffer.from(card, "base64").toString("utf8") };
}

function prepare(cwd, group, name, dependencies) {
  mkdirSync(cwd, { recursive: true });
  for (const file of ["theme.json", "tsconfig.json"]) copyFileSync(join(repo, file), join(cwd, file));
  writeFileSync(join(cwd, "nsh.json"), JSON.stringify({
    id: "org.maomi.gallery." + group.toLowerCase(), name, entry: "App.tsx",
    version: "1.0.0", build: 1, theme: "theme.json", capabilities: { windows: true }, dependencies,
  }, null, 2));
}

function project(sample) {
  const { group } = sample;
  const { files: clipboard, card } = capture(sample, false);
  const { files: native } = capture(sample, true);
  const cwd = join(dir, group);
  const sources = [];
  const data = descriptor(group);
  const section = data.demos[sample.section ?? sample.component] ?? data.demos[""];
  const packages = new Set();
  for (const [file, text] of clipboard) {
    const tab = section.files.find(item => data.sources[item.file] === file);
    assert.ok(tab, "Missing example tab " + file);
    const reference = exampleText(read(join(repo, file)), tab);
    assert.equal(lf(native.get(file)), lf(text), file + " differs from native Gallery");
    assert.equal(lf(text), lf(reference), file + " differs from source");
    for (const [, spec] of text.matchAll(/\bfrom\s+["'](maomi-[^"']+)["']/g)) {
      const pkg = spec.split("/")[0];
      const dependency = manifest.dependencies[pkg];
      assert.ok(dependency && JSON.parse(read(join(repo, dependency.path, "nsh.json"))).exports[spec], "Private import " + spec);
      packages.add(pkg);
    }
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), text);
    if (tab.native) writeFileSync(join(cwd, file + ".ts"), stylesheet(file, lf(text)).code);
    sources.push({ file, bytes: Buffer.byteLength(text), sha256: createHash("sha256").update(text).digest("hex"),
      exactNative: native.get(file) === text, exactReference: reference === text });
  }
  const dependencies = Object.fromEntries([...packages].sort().map(name => {
    const dep = manifest.dependencies[name];
    return [name, { ...dep, path: unix(relative(cwd, join(repo, dep.path))) }];
  }));
  prepare(cwd, group, sample.component, dependencies);
  // The NSH bindings are compiled from the CSS captured from the Gallery.
  writeFileSync(join(cwd, "App.tsx"), launcher(group, sample.entry));
  for (const file of sample.support ?? []) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    copyFileSync(join(repo, file), join(cwd, file));
  }
  run(cwd, group + "-check", ["check", "--offline"]);
  run(cwd, group + "-build", ["build", "--release", "--offline"]);
  const replay = run(cwd, group + "-replay", ["test", "--target", target, "--headless", "--offline", "App.tsx"],
    interact.toString() + "\nawait interact(" + JSON.stringify(group) + ', "replay.png");');
  const event = replay.match(/GALLERY_EVENT ([^\r\n]+)/)?.[1];
  assert.ok(event, "Missing replay event");
  return {
    group, query: sample.query, component: sample.component, event, packages: Object.keys(dependencies), sources,
    card: group === "desktopStudio" ? desktopCard(card, dependencies) : undefined,
    screenshots: [group + "-live.png", group + "-code.png", group + "/replay.png"],
  };
}

// A second, minimal consumer uses just the TSX copied from the live battery
// tile. It imports neither DesktopStudio nor the gallery's effect registry.
function desktopCard(card, dependencies) {
  assert.deepEqual(Object.keys(dependencies), ["maomi-ui", "maomi-ui-designs"]);
  assert.ok(card, "Missing TSX copied from the battery card");
  assert.match(lf(card), /^import { DesktopGauge } from "maomi-ui-designs\/desktop";\s+export function Example\(\) {\s+return <DesktopGauge label="电池充电" variant="battery" value={0\.88} \/>;\s*}\s*$/);
  const cwd = join(dir, "desktopGauge");
  prepare(cwd, "desktopGauge", "DesktopGauge", dependencies);
  writeFileSync(join(cwd, "Battery.tsx"), card);
  writeFileSync(join(cwd, "App.tsx"), `
import { mount, signal, Text, View } from "nsh";
import { Button, createThemeEnvironment, ThemeProvider, useTheme } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { AsyncActionButton, desktopTools, useDesktopMotionActive, type AsyncActionStatus } from "maomi-ui-designs/desktop";
import { Example } from "./Battery";

const theme = createThemeEnvironment(() => ({ appearance: "light", density: "standard", motion: "reduced" }));
const local = { name: "sample", components: { Button: { class: "bg-[#334455]" } } };
function Action() {
  const active = useDesktopMotionActive();
  const settings = useTheme();
  const status = signal<AsyncActionStatus>("idle");
  const count = signal(0);
  return <View style={{ gap: 12 }}>
    <Text testID="state">{settings.motion + " / " + (active() ? "playing" : "static") + " / " + status() + " / " + count()}</Text>
    <AsyncActionButton testID="submit" status={status()} label="Save" delay={0}
      onPress={() => { count.update(n => n + 1); status.set("running"); }} />
    <Button testID="fail" label="Simulate failure" onPress={() => status.set("failed")} />
    <Button testID="finish" label="Complete" onPress={() => status.set("completed")} />
  </View>;
}
mount(() => <Window id="main" defaultSize={{ width: 520, height: 500 }}>
  <View style={{ padding: 24, gap: 16 }}>
    <Button testID="outside" label="Default" />
    <ThemeProvider value={theme} kits={[desktopTools, local]}>
      <Button testID="inside" label="Desktop kit" />
      <Example />
      <ThemeProvider components={{ Button: { class: "bg-[#1b6e57]" } }}><Action /></ThemeProvider>
    </ThemeProvider>
  </View>
</Window>);`);
  run(cwd, "desktopGauge-check", ["check", "--offline"]);
  run(cwd, "desktopGauge-build", ["build", "--release", "--offline"]);
  run(cwd, "desktopGauge-replay", ["test", "--target", target, "--headless", "--offline", "App.tsx"], `
    await app.waitFor("88%");
    const color = id => app.viewStyle("id:" + id)?.backgroundColor;
    if (color("outside") === "#334455ff" || color("inside") !== "#334455ff" || color("submit") !== "#1b6e57ff")
      throw Error("Styles " + JSON.stringify(["outside", "inside", "submit"].map(color)));
    const state = value => app.waitUntil(() => app.texts("id:state")[0] === "reduced / static / " + value);
    await state("idle / 0");
    await app.press("id:submit");
    await state("running / 1");
    if (app.enabled("id:submit")) throw Error("Duplicate submission allowed");
    await app.press("id:fail");
    await state("failed / 1");
    await app.press("id:submit");
    await state("running / 2");
    await app.press("id:finish");
    await state("completed / 2");
    await app.screenshot("card.png");
    console.log("GALLERY_EVENT desktopGauge", app.texts("id:state"), ["outside", "inside", "submit"].map(color));
  `);
  return { file: "desktopGauge/Battery.tsx", bytes: Buffer.byteLength(card),
    sha256: createHash("sha256").update(card).digest("hex"), screenshot: "desktopGauge/card.png",
    event: "88% battery, reduced motion, scoped styles, failed save and retry" };
}

for (const sample of samples.filter(item => !groups.length || groups.includes(item.group))) {
  report.samples.push(project(sample));
  writeFileSync(join(dir, "report.json"), JSON.stringify({ ...report, updated: new Date().toISOString() }, null, 2) + "\n");
}
console.log("Passed " + report.samples.length + " Gallery replays in " + dir);
