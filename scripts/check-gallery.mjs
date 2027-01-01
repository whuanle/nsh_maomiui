// Build metadata only. NSH packages the original, reviewed source via ?url.
import { existsSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, copyFileSync } from "node:fs";
import { posix as path } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { showcaseGroups, galleryPath, showcaseIndex } from "../src/workbench/pages/showcaseCatalog.ts";
import { examples, launcher } from "./gallery-examples.mjs";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const read = file => readFileSync(file, "utf8");
const manifest = JSON.parse(read("nsh.json"));
const ids = new Map();
const chunks = [];
const root = "src/workbench/pages";
const output = root + "/gallerySources.ts";
const resolve = (file, name) => {
  const target = path.normalize(path.join(path.dirname(file), name));
  const match = [target, target + ".ts", target + ".tsx"].find(candidate => existsSync(candidate));
  if (!match || match !== "theme.json" && !/^(?:apps\/theme-studio|cases|examples|src\/workbench)\//.test(match)) throw Error("Invalid source " + target);
  return match;
};

// A motion card renders one branch of demo(). Index the real branches, including
// shared renderers, independently of the small standalone "Copy TSX" examples.
function motionSections(file, index, ranges) {
  const lines = read(file).split(/\r?\n/);
  const start = lines.indexOf("  function demo() {");
  const end = lines.indexOf("    }", start);
  const entries = read(file).match(/export const desktopEffects = \[([\s\S]*?)\] as const;/)?.[1];
  if (start < 0 || end <= start || !entries) throw Error("Missing desktop motion renderer");
  const pending = new Set([...entries.matchAll(/\["([^"]+)"/g)].map(match => match[1]));
  let next = end;
  for (let i = end - 1; i > start; i--) {
    const marker = lines[i].trim().match(/^\/\/ @demo (.+)$/);
    const keys = marker ? marker[1].split(" ") : [...lines[i].matchAll(/case "([^"]+)":/g)].map(match => match[1]);
    for (const key of keys) {
      if (!pending.delete(key) || ranges[key]) throw Error("Invalid desktop demo " + key);
      ranges[key] = [index, marker ? i + 1 : i, next];
    }
    if (keys.length || lines[i].includes("switch (key)")) next = i;
  }
  if (pending.size) throw Error("Missing desktop demos: " + [...pending].join(", "));
}

// Sections locate the demo inside the original file without cutting out its
// imports, state, event handlers or helpers when the file is viewed or copied.
function sections(id, files) {
  const ranges = {};
  const [main, component] = examples[id];
  const shared = Object.values(examples).filter(([path]) => path === main).length > 1;
  // Modules that host several complete examples also support opening a whole
  // function, including its local helpers when those implement the demo.
  function functionRange(file, first, last = first) {
    const lines = read(file).split(/\r?\n/);
    const find = name => lines.findIndex(line => line.replace(/^export /, "").startsWith("function " + name + "("));
    const from = find(first), start = find(last);
    const to = lines.indexOf("}", start) + 1;
    if (from < 0 || start < from || to <= start || !files.includes(file)) throw Error("Missing example " + last);
    return [files.indexOf(file), from, to];
  }
  if (id === "desktopStudio") {
    for (const [file, names] of [
      [main, ["Transfers", "Connections"]],
      ["cases/desktop-workspace.tsx", ["DesktopWorkspace", "DesktopSettings"]],
      ["cases/desktop-tools.tsx", ["DesktopTools", "PassphraseDemo"]],
    ]) for (const name of names) ranges[name] = functionRange(file, name);
  }
  files.forEach((file, index) => {
    if (!file.endsWith(".tsx")) return;
    if (file === "cases/desktop-motion.tsx") return motionSections(file, index, ranges);
    const lines = read(file).split(/\r?\n/);
    let from = 0, to = lines.length;
    if (file === main && shared) {
      const first = { actions: "DraftEditor", tasks: "ExportQueue" }[id] ?? component;
      [, from, to] = functionRange(file, first, component);
    }
    let start;
    for (let n = from; n < to; n++) {
      const line = lines[n].trim();
      if (line === "{/* @demo */}" || line === "/* @demo */") {
        if (start !== undefined) throw Error("Unclosed demo in " + file + ":" + start);
        start = n + 1;
      }
      const footer = line.match(/^\{props\.footer\?\.\("([\w-]+)"/);
      if (!footer) continue;
      if (start === undefined || start >= n || ranges[footer[1]]) throw Error("Invalid demo in " + file + ":" + (n + 1));
      if (lines.slice(start, n).some(line => line.includes("props.footer"))) throw Error("Gallery footer in snippet: " + footer[1]);
      // The platform section mounts a full window through a helper component.
      ranges[footer[1]] = id === "platform" && footer[1] === "CustomWindow"
        ? functionRange(file, "dimensions", "WindowPreview") : [index, start, n];
      start = undefined;
    }
    if (start !== undefined) throw Error("Unclosed demo in " + file + ":" + start);
    if (file === main && shared && !Object.keys(ranges).length) ranges[""] = [index, from, to];
  });
  return ranges;
}

function descriptor(id) {
  const files = new Set(), assets = new Set(), packages = new Set(["maomi-ui"]);
  function collect(file, code) {
    if (files.has(file)) return;
    if (file !== "App.tsx") files.add(file);
    for (const [, spec] of code.matchAll(/\bfrom\s+["']([^"']+)["']/g)) {
      if (spec.startsWith("maomi-")) {
        const pkg = spec.split("/")[0];
        if (!manifest.dependencies[pkg]) throw Error("Unpublished import " + spec);
        packages.add(pkg);
      } else if (spec.startsWith(".")) {
        const next = resolve(file, spec);
        if (/\.(?:ts|tsx|json)$/.test(next)) collect(next, read(next));
        else assets.add(next);
      }
    }
  }
  // The reader follows the example's imports. The standalone runner has
  // additional dependencies of its own, such as the application locale provider.
  const [main] = examples[id];
  collect(main, read(main));
  const data = [...files].map(file => {
    if (!ids.has(file)) ids.set(file, "src" + ids.size);
    return ids.get(file);
  });
  chunks.push('  ' + id + ': { files: [' + data.join(", ") + '], sections: ' +
    JSON.stringify(sections(id, [...files])) + ', assets: ' + JSON.stringify([...assets]) + ' },');
  const entry = launcher(id);
  collect("App.tsx", entry);
  const pkg = [...packages].sort();
  return { id, entry, files: [...files, ...assets], pkg };
}

const records = Object.keys(examples).map(descriptor);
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
  if (group.id === "themeStudio") continue;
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
const coverage = ["# Gallery 组件覆盖", "",
  "由 `node scripts/check-gallery.mjs --write` 从实际目录生成。按公开组件去重，共 " + showcaseIndex.length + " 项。" +
  "同名控件使用导入别名，多个入口对同一控件的重复导出只计一次。主题设计器和系统对话服务单列在[使用说明](gallery.md)中。", "",
  "| 包 | 组件数 |", "| --- | ---: |", ...[...counts].sort().map(([name, count]) => "| `" + name + "` | " + count + " |"), "",
  "## 展示位置", "", "下表记录代码入口。各宿主的可用范围和独立启动方式见[运行说明](gallery.md)。", "",
  "| 示例 | 公开导入路径 | 名称 |", "| --- | --- | --- |", ...rows, ""].join("\n");
if (process.argv.includes("--write")) writeFileSync("docs/gallery-coverage.md", coverage);
else if (read("docs/gallery-coverage.md").replaceAll("\r\n", "\n") !== coverage) throw Error("Update docs/gallery-coverage.md with --write");
const lines = ["// Generated by node scripts/check-gallery.mjs --write. No embedded copy of the component source.",
  'import type { ShowcaseGroup } from "./showcaseCatalog";'];
for (const [file, name] of ids) lines.push('import ' + name + 'Url from "' + path.relative(root, file).replace(/^(?!\.)/, "./") + '?url";');
lines.push("");
for (const [file, name] of ids) lines.push('const ' + name + ' = { path: "' + file + '", url: ' + name + 'Url };');
lines.push("", "export interface GallerySource {", "  files: { path: string; url: string }[];",
  "  sections: Record<string, [file: number, start: number, end: number]>;", "  assets: string[];", "}", "", "export const gallerySources: Record<ShowcaseGroup[\"id\"], GallerySource> = {",
  ...chunks, "};", "");
const generated = lines.join("\n");
if (process.argv.includes("--write")) writeFileSync(output, generated);
else if (read(output).replaceAll("\r\n", "\n") !== generated) throw Error("Refresh the offline gallery with node scripts/check-gallery.mjs --write");
console.log(records.length + " examples, " + ids.size + " source files");
if (process.argv.includes("--compile")) {
  mkdirSync("output", { recursive: true });
  const dir = mkdtempSync("output/gallery-check-");
  for (const { id, entry, files, pkg } of records) {
    const cwd = dir + "/" + id;
    for (const file of [...files, "theme.json", "tsconfig.json"]) {
      mkdirSync(cwd + "/" + path.dirname(file), { recursive: true });
      copyFileSync(file, cwd + "/" + file);
    }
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
