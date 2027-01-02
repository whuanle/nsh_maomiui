// Use the same TSX and style slices that the offline Gallery exposes to users.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { plotPages } from "../src/workbench/pages/showcaseCatalog.ts";
import { exampleText } from "../src/workbench/pages/galleryExample.ts";
import { descriptor } from "./gallery/catalog.mjs";
import { plotCards } from "./gallery/sections.mjs";
import { examples, launcher } from "./gallery-examples.mjs";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const read = file => readFileSync(file, "utf8");
mkdirSync("output", { recursive: true });
const dir = join(mkdtempSync("output/plot-examples-"), "Maomi-Plot-Examples");
mkdirSync(dir);
const write = (file, text) => writeFileSync(join(dir, file), text);
const manifest = JSON.parse(read("nsh.json"));
const dependencies = {};
for (const pkg of ["maomi-ui", "maomi-ui-plot"]) {
  const spec = manifest.dependencies[pkg];
  const path = "./packages/" + pkg;
  cpSync(spec.path, join(dir, path), {recursive: true, filter: file => ![".nsh","target","node_modules"].includes(basename(file))});
  dependencies[pkg] = { ...spec, path };
}
write("theme.json", read("theme.json"));
write("tsconfig.json", JSON.stringify({ extends: "./.nsh/tsconfig.json", include: ["App.tsx", "charts/**/*.ts", "charts/**/*.tsx"] }, null, 2));
const table = [], entries = [];
for (const [page, title] of plotPages) {
  const { demos, sources } = descriptor(page);
  for (const card of plotCards(examples[page][0], read)) {
    const demo = demos[card.id];
    if (!demo || demo.files.length !== 2 || demo.assets.length) throw Error("Review dependencies of " + card.id);
    const folder = "charts/" + page + "/" + card.id + "/";
    mkdirSync(join(dir, folder), { recursive: true });
    const tabs = demo.files.flatMap(tab => tab.native ? [tab, tab.native] : [tab]);
    let name;
    for (const tab of tabs) {
      const path = sources[tab.file];
      const source = exampleText(read(path), tab);
      if (path.endsWith(".tsx")) name = source.match(/export function (\w+)\(/)?.[1];
      write(folder + basename(path), source + "\n");
    }
    if (!name) throw Error("Missing entry for " + card.id);
    const app = launcher(page, {name}).replace('"./cases/gallery/', '"./');
    write(folder + "App.tsx", app);
    entries.push(folder + "App.tsx");
    table.push("| " + page + " " + title + " | [" + card.title[0] + "](" + folder + page + ".tsx) | "
      + card.title[1] + " | [App.tsx](" + folder + "App.tsx) |");
  }
}
write("App.tsx", 'import "./' + entries[0].slice(0,-4) + '";\n');
write("nsh.json", JSON.stringify({ name: "Maomi Plot Examples", id: "org.maomi.plotexamples",
  version: "1.0.0", build: 1, entry: "App.tsx", theme: "theme.json", appearance: "system",
  capabilities: { windows: true, clipboard: true }, dependencies }, null, 2));
write("README.md", [
  "# Maomi Plot 图表示例", "",
  "共 " + plotPages.length + " 个组件、" + table.length + " 个独立示例。含 maomi-ui 和 maomi-ui-plot 本地源码及主题。使用 NSH 0.11.1，在解压后的根目录运行下列命令。", "",
  "```sh", "nsh run charts/PlotEditor/PlotEditor/App.tsx", "nsh run charts/TimeSeriesPlot/TimeSeriesPlot/App.tsx",
  "nsh run charts/ComboPlot/ComboBrushZoom/App.tsx", "nsh run charts/DotMap/MapCluster/App.tsx",
  "nsh run charts/VennPlot/VennThree/App.tsx", "```", "",
  "单击下表的示例标题查看组件代码。在自己的 Maomi 项目中复用时，复制同目录下的 TSX、CSS 和 .css.ts 三个同名文件。App.tsx 只负责启动窗口。", "",
  "| 组件 | 示例源码 | English | 启动文件 |", "| --- | --- | --- | --- |", ...table, "",
].join("\n"));
// Checking snippets alone cannot detect a missing desktop window capability.
if (process.argv.includes("--verify")) {
  const options = { cwd:dir, stdio:["ignore",2,2] };
  execFileSync("nsh",["check","--offline"],options);
  const test = "verify.test.tsx";
  write(test, ['import { test, open } from "nsh/test";',...entries.map(path =>
    'test("' + path + '", async () => { await open("./' + path + '", {width:980,height:780}); });')].join("\n"));
  try {
    execFileSync("nsh",["test","--offline",test],options);
    if (process.platform === "darwin") {
      execFileSync("nsh",["test","--offline","--target","macos","--headless","App.tsx"],
        {...options,stdio:["pipe",2,2],input:"await app.wait(200);\n"});
    }
  } finally {
    unlinkSync(join(dir,test));
  }
}
console.log(dir);
