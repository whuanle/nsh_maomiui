// Generate NSH style bindings and offline source metadata for the Gallery.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, copyFileSync } from "node:fs";
import { posix as path } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { componentPages, plotPages, showcaseGroups, galleryPath, showcaseIndex } from "../src/workbench/pages/showcaseCatalog.ts";
import { descriptor } from "./gallery/catalog.mjs";
import { plotCards } from "./gallery/sections.mjs";
import { stylesheet } from "./gallery/styles.mjs";
import { exampleText } from "../src/workbench/pages/galleryExample.ts";
import { examples } from "./gallery-examples.mjs";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const read = file => readFileSync(file, "utf8");
const manifest = JSON.parse(read("nsh.json"));
const ids = new Map();
const chunks = [];
const root = "src/workbench/pages";
const output = root + "/gallerySources.ts";
const barrel = "cases/gallery/index.ts";
const exports = ["// Generated from componentPages by node scripts/check-gallery.mjs --write.",
  ...componentPages.map(([name]) => 'export { ' + name + 'Example as ' + name + ' } from "./' + name + '";'), ""].join("\n");
if (process.argv.includes("--write")) writeFileSync(barrel, exports);
else if (read(barrel).replaceAll("\r\n", "\n") !== exports) throw Error("Refresh " + barrel + " with --write");
const records = Object.keys(examples).map(id => descriptor(id, { write: process.argv.includes("--write") }));
for (const { id, sources, demos } of records) {
  const data = sources.map(file => {
    if (!ids.has(file)) ids.set(file, "src" + ids.size);
    return ids.get(file);
  });
  chunks.push('  ' + id + ': { files: [' + data.join(", ") + '], sections: ' +
    JSON.stringify(demos) + ' },');
}

const inventory = read("tests/gallery-coverage.test.tsx");
for (const { path: folder } of Object.values(manifest.dependencies)) {
  for (const id of Object.keys(JSON.parse(read(folder + "/nsh.json")).exports)) {
    if (!inventory.includes('from "' + id + '"')) throw Error("Add the public entry to the Gallery coverage test: " + id);
  }
}
const aliases = { PlotGrid: "Grid as PlotGrid", CoreMotionView: "MotionView as CoreMotionView" };
const counts = new Map();
const rows = [];
for (const group of showcaseGroups) {
  if (!examples[group.id]) throw Error("Gallery group has no source: " + group.id);
  const code = examples[group.id][0];
  if (group.id === "themeStudio" || group.id === "SystemDialog") continue;
  const paths = new Map();
  for (const name of group.names) {
    const spec = galleryPath(group, name);
    const pkg = spec.split("/")[0];
    counts.set(pkg, (counts.get(pkg) ?? 0) + 1);
    if (!paths.has(spec)) paths.set(spec, []);
    paths.get(spec).push(aliases[name] ?? name);
  }
  for (const [spec, names] of paths) rows.push("| [" + group.title[0] + "](../" + code + ") | `" + spec + "` | " + names.map(n => "`" + n + "`").join(" · ") + " |");
}
const byId = new Map(records.map(record => [record.id, record]));
const individual = new Map([["maomi-ui", 0], ["maomi-ui-plot", 0]]);
for (const { group, name } of showcaseIndex) {
  const pkg = galleryPath(group, name).split("/")[0];
  if (!individual.has(pkg)) continue;
  if (group.names.length !== 1) throw Error("Add an individual Gallery page for " + name);
  const { sources, demos } = byId.get(group.id);
  if (!Object.keys(demos).length) throw Error("Add a Gallery example for " + name);
  // Check the code that users actually see, including secondary examples on a page.
  // The tag boundary distinguishes components such as Text and TextField.
  const tag = new RegExp("<" + name + "[\\s/><]");
  for (const [id, demo] of Object.entries(demos)) {
    const label = group.id + "/" + (id || name);
    if (!demo.files.some(tab => tab.native)) throw Error("Missing example CSS for " + label);
    if (!demo.files.some(tab => sources[tab.file].endsWith(".tsx") && tag.test(exampleText(read(sources[tab.file]), tab)))) {
      throw Error("Missing <" + name + "> in the displayed example for " + label);
    }
    individual.set(pkg, individual.get(pkg) + 1);
  }
}
const coverage = ["# Gallery 组件覆盖", "",
  "由 `node scripts/check-gallery.mjs --write` 从实际目录生成。按公开组件去重，共 " + showcaseIndex.length + " 项。" +
  "同名控件使用导入别名，多个入口对同一控件的重复导出只计一次。主题设计器和系统对话服务单列在[使用说明](gallery.md)中。", "",
  ...[...individual].map(([pkg, total]) => "`" + pkg + "` 的 " + counts.get(pkg) + " 个组件各有独立的菜单项和示例页面，共 " + total + " 个案例。\n"),
  "「图表与监控」保留以下综合示例，组件数按独立页面统计。\n",
  showcaseGroups.filter(group => group.category === "charts").map(group =>
    "[" + group.title[0] + "](../" + examples[group.id][0] + ")").join(" · "), "",
  "| 包 | 组件数 |", "| --- | ---: |", ...[...counts].sort().map(([name, count]) => "| `" + name + "` | " + count + " |"), "",
  "## 展示位置", "", "下表记录代码入口。各宿主的可用范围和独立启动方式见[运行说明](gallery.md)。", "",
  "| 示例 | 公开导入路径 | 名称 |", "| --- | --- | --- |", ...rows, ""].join("\n");
if (process.argv.includes("--write")) writeFileSync("docs/gallery-coverage.md", coverage);
else if (read("docs/gallery-coverage.md").replaceAll("\r\n", "\n") !== coverage) throw Error("Update docs/gallery-coverage.md with --write");
const lines = ["// Generated by node scripts/check-gallery.mjs --write. No embedded copy of the component source.",
  'import type { ExampleSection } from "./galleryExample";',
  'import type { ShowcaseGroup } from "./showcaseCatalog";'];
for (const [file, name] of ids) lines.push('import ' + name + 'Url from "' + path.relative(root, file).replace(/^(?!\.)/, "./") + '?url";');
lines.push("");
for (const [file, name] of ids) lines.push('const ' + name + ' = { path: "' + file + '", url: ' + name + 'Url };');
lines.push("", "export interface GallerySource {", "  files: { path: string; url: string }[];",
  "  sections: Record<string, ExampleSection>;", "}", "", "export const gallerySources: Record<ShowcaseGroup[\"id\"], GallerySource> = {",
  ...chunks, "};", "");
// Derive bilingual search targets from the exact cards that own code tabs.
lines.push("export interface PlotDemo { id: string; title: readonly [string, string] }",
  "export const plotDemos: Record<string, readonly PlotDemo[]> = {");
const plotKeys = new Set();
for (const [name] of plotPages) {
  const ids = Object.keys(byId.get(name).demos);
  const cards = plotCards(examples[name][0], read);
  if (cards.length !== ids.length || new Set(cards.map(c => c.title[0])).size !== ids.length)
    throw Error("Each plot card needs a unique bilingual title and code target in " + name);
  for (const card of cards) {
    if (!ids.includes(card.id) || plotKeys.has(card.id)) throw Error("Invalid plot example target " + card.id);
    plotKeys.add(card.id);
  }
  lines.push("  " + name + ": " + JSON.stringify(cards) + ",");
}
lines.push("};", "");
const generated = lines.join("\n");
if (process.argv.includes("--write")) writeFileSync(output, generated);
else if (read(output).replaceAll("\r\n", "\n") !== generated) throw Error("Refresh the offline gallery with node scripts/check-gallery.mjs --write");
console.log(records.length + " examples, " + ids.size + " source files");
if (process.argv.includes("--compile")) {
  mkdirSync("output", { recursive: true });
  const dir = mkdtempSync("output/gallery-check-");
  for (const { id, entry, files, pkg, demos, sources } of records) {
    // Keep Plot and plot (also Grid and grid) isolated on case-insensitive volumes.
    const cwd = mkdtempSync(dir + "/" + id + "-");
    for (const file of [...files, "theme.json"]) {
      mkdirSync(cwd + "/" + path.dirname(file), { recursive: true });
      copyFileSync(file, cwd + "/" + file);
    }
    // Type-check the exact set of tabs for each demo in its own directory.
    // Unrelated files in the full application must not satisfy missing imports.
    const config = JSON.parse(read("tsconfig.json"));
    config.include.push("snippets/**/*.ts", "snippets/**/*.tsx");
    for (const [name, demo] of Object.entries(demos)) {
      for (const tab of demo.files) {
        const file = sources[tab.file];
        const snippet = cwd + "/snippets/" + (name || id) + "/" + file;
        mkdirSync(path.dirname(snippet), { recursive: true });
        const text = exampleText(read(file), tab);
        writeFileSync(snippet, text);
        if (tab.native) {
          // Both copy actions must produce the same NSH module. The compiler
          // adds a header comment and the reader adds whitespace between exports.
          const compiled = stylesheet(file, text).code;
          const native = exampleText(read(sources[tab.native.file]), tab.native);
          const body = code => code.split("\n").filter(line => line && !line.startsWith("// Generated ")).join("\n");
          if (body(compiled) !== body(native)) throw Error("Style mismatch in " + id + "/" + name + " " + file);
          writeFileSync(snippet + ".ts", native);
        }
      }
    }
    writeFileSync(cwd + "/tsconfig.json", JSON.stringify(config));
    const dependencies = Object.fromEntries(pkg.map(name => [name, {
      ...manifest.dependencies[name], path: "../../../" + manifest.dependencies[name].path,
    }]));
    writeFileSync(cwd + "/nsh.json", JSON.stringify({ ...manifest, dependencies }));
    writeFileSync(cwd + "/App.tsx", entry);
    console.log("Checking " + id);
    execFileSync("nsh", ["check"], { cwd, stdio: "inherit" });
    execFileSync("nsh", ["build", "--release"], { cwd, stdio: "inherit" });
  }
}
