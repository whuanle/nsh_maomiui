// The automated run substitutes file-picking paths only. All reads and writes go through NSH.
import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import assert from "node:assert/strict";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const output = join(repo, "output");
mkdirSync(output, { recursive: true });
const dir = mkdtempSync(join(output, "editor-"));
const data = join(dir, "data");
mkdirSync(data);
const target = process.platform === "darwin" ? "macos" : process.platform === "win32" ? "windows" : "linux";
const workspace = JSON.parse(readFileSync(join(repo, "nsh.json"), "utf8"));
const dependencies = {};
for (const name of ["maomi-ui", "maomi-ui-editor"]) {
  const dep = workspace.dependencies[name];
  dependencies[name] = { ...dep, path: "../../" + dep.path };
}
writeFileSync(join(dir, "nsh.json"), JSON.stringify({
  id: "org.maomi.editor.trial", name: "Maomi Editor", entry: "App.tsx", version: "1.0.0", build: 1, dependencies,
  theme: "theme.json", capabilities: { windows: true, picker: true, fs: { read: [data], write: [data] } },
}));
const studio = join(repo, "apps/editor-studio");
for (const file of readdirSync(studio)) {
  if (/\.tsx?$/.test(file) || ["icon.svg", "theme.json", "samples"].includes(file)) {
    cpSync(join(studio, file), join(dir, file), { recursive: true });
  }
}
const code = join(data, "greeting.ts");
const note = join(data, "brief.maomi");
copyFileSync(join(repo, "tests/editor-data/greeting.ts"), code);
const original = readFileSync(code, "utf8");
const picture = readFileSync(join(repo, "cases/media/dawn.png")).toString("base64");
function run(name, source, steps, dark = false, destinations) {
  const paths = Array.isArray(source) ? source : [source];
  writeFileSync(join(dir, "App.tsx"), `
    import { mount, setColorScheme } from "nsh";
    import { readFile, writeFile } from "fs/promises";
    import { Window } from "maomi-ui/platform";
    import { Workspace } from "./Workspace";
    const paths = ${JSON.stringify(paths)};
    const pick = async () => paths.shift() ?? null;
    const destinations = ${JSON.stringify(destinations ?? paths)};
    const files = { read: readFile, write: writeFile, open: pick, save: async () => destinations.shift() ?? null };
    setColorScheme("${dark ? "dark" : "light"}");
    mount(() => <Window id="main" defaultSize={{width: 1120, height: 760}}><Workspace files={files}/></Window>);
  `);
  const args = ["test", "--headless", "--target", target, "App.tsx"];
  if (["long", "mixed", "switching"].includes(name)) args.splice(1, 0, "--fps", "--verbose");
  const result = spawnSync("nsh", args, {
    cwd: dir, input: 'await app.waitFor("山谷的第一束光");\n' + steps + '\nawait app.wait(180); await app.screenshot("' + name + '.png");',
    encoding: "utf8", timeout: 90000, maxBuffer: 8192 * 1024,
  });
  if (result.error) throw result.error;
  const log = result.stdout + result.stderr;
  writeFileSync(join(dir, name + ".log"), log);
  const lines = log.split("\n").filter(line => /TRIAL|fps|passed|failed/.test(line));
  console.log(name, lines.filter((line, i) => !line.includes("nsh::fps") || i === 0 || i >= lines.length - 12).join("\n"));
  assert.equal(result.status, 0, log.slice(-2800));
}

console.log(dir);
run("source", code, `
  await app.press("id:studio-open"); await app.waitFor("greeting.ts");
  await app.press("id:studio-find"); await app.type("id:studio-query", "下午好");
  await app.type("id:studio-replacement", "早上好"); await app.press("id:studio-replace-all");
  await app.press("id:studio-diff");
`);
run("save", code, `
  await app.press("id:studio-open"); await app.waitFor("greeting.ts");
  await app.press("id:studio-find"); await app.type("id:studio-query", "下午好");
  await app.type("id:studio-replacement", "早上好"); await app.press("id:studio-replace-all");
  await app.keyboard.press("mod+s"); await app.waitFor("已保存并核对");
`);
assert.equal(readFileSync(code, "utf8"), original.replace("下午好", "早上好"));
run("reopen", code, `
  await app.press("id:studio-open"); await app.waitFor("greeting.ts");
  if (!app.value("id:studio-code").includes("早上好")) throw new Error("Source not restored");
`, true);
run("compose", note, `
  await app.press("id:editor-create"); await app.press("id:studio-rich"); await app.type("id:studio-note","清晨的山谷");
  await app.keyboard.press("mod+a"); await app.press("id:studio-bold"); await app.press("id:studio-heading");
  await app.keyboard.press("right"); await app.keyboard.press("enter");
  await app.type("id:studio-note","山脊亮起来的时候，薄雾还留在林间。");
  await app.keyboard.press("enter"); await app.type("id:studio-note", "山谷地图");
  for (let i = 0; i < 4; i++) await app.keyboard.press("shift+left");
  await app.press("id:studio-link"); await app.type("id:studio-url", "https://example.com/valley");
  await app.press("id:studio-apply"); await app.press("id:studio-list");
  await app.keyboard.press("right"); await app.keyboard.press("enter");
  await app.type("id:studio-note", "观景台"); await app.keyboard.press("enter"); await app.keyboard.press("enter");
  app.onPick(() => [{ name: "dawn.png", type: "image/png", data: new Uint8Array(Buffer.from("${picture}", "base64")) }]);
  await app.press("id:studio-image"); await app.wait(150); await app.keyboard.press("enter");
  await app.press("id:studio-table"); await app.type("id:studio-note", "地点");
  await app.keyboard.press("tab"); await app.type("id:studio-note", "时间");
  await app.keyboard.press("tab"); await app.type("id:studio-note", "天气");
  await app.press("id:studio-add-row"); await app.keyboard.press("tab");
  await app.type("id:studio-note", "山谷"); await app.keyboard.press("tab"); await app.type("id:studio-note", "06:30");
  await app.keyboard.press("tab"); await app.type("id:studio-note", "薄雾");
  await app.keyboard.press("mod+f"); await app.type("id:studio-query", "山脊");
  await app.type("id:studio-replacement", "远山"); await app.press("id:studio-next");
  await app.screenshot("rich-search.png"); await app.press("id:studio-replace-all");
  await app.press("id:studio-undo"); await app.waitFor("匹配 1");
  await app.press("id:studio-redo"); await app.waitFor("匹配 0"); await app.press("id:studio-find");
  await app.press("id:studio-save"); await app.waitFor("已保存并核对");
`);
const saved = readFileSync(note, "utf8");
assert.equal(JSON.parse(saved).version, 1);
const blocks = JSON.parse(saved).doc.content;
for (const part of ["清晨的山谷", "heading", "bold", "远山亮起来", "观景台", "06:30", "dawn.png", "data:image/png;base64," + picture]) {
  assert.ok(saved.includes(part), part.slice(0, 32));
}
const list = blocks.find(block => block.type === "bulletList");
assert.equal(list.content.length, 2);
const link = list.content[0].content[0].content[0];
assert.equal(link.text, "山谷地图");
assert.equal(link.marks.find(mark => mark.type === "link").attrs.href, "https://example.com/valley");
const rows = blocks.find(block => block.type === "table").content;
assert.equal(rows.length, 4);
assert.deepEqual(rows[1].content.map(cell => cell.content[0].content[0].text), ["山谷", "06:30", "薄雾"]);
run("restored", note, `
  await app.press("id:studio-open"); await app.waitFor("brief.maomi"); await app.waitFor("清晨的山谷");
  if (app.spanStyle("id:studio-note >> text:清晨的山谷").fontWeight !== 700) throw new Error("Bold lost");
  await app.press("id:studio-save"); await app.waitFor("已保存并核对");
`);
assert.deepEqual(JSON.parse(readFileSync(note, "utf8")), JSON.parse(saved));
// Exercise an actual NSH capability rejection against a disposable sentinel outside the allowed data directory.
const denied = join(dir, "blocked.ts");
const recovered = join(data, "recovered.ts");
writeFileSync(denied, "untouched");
run("recovered", code, `
  await app.keyboard.press("mod+n");
  await app.type("id:studio-code", "const city = '广州';");
  await app.keyboard.press("mod+s"); await app.waitFor("id:studio-error");
  if (!app.texts("id:studio-error").join("").includes("草稿已保留")) throw new Error("Failure not reported");
  if (app.value("id:studio-code") !== "const city = '广州';") throw new Error("Draft lost");
  await app.screenshot("denied.png");
  await app.keyboard.press("mod+shift+s"); await app.waitFor("已保存并核对");
`, false, [denied, recovered]);
assert.equal(readFileSync(denied, "utf8"), "untouched");
assert.equal(readFileSync(recovered, "utf8"), "const city = '广州';");

const article = join(data, "article.md");
const brief = readFileSync(join(repo, "tests/editor-data/brief.md"), "utf8");
writeFileSync(article, brief.repeat(6));
run("markdown", article, `
  await app.press("id:studio-open"); await app.waitFor("article.md");
  await app.press("id:studio-read"); await app.scroll("id:studio-scroll", 380); await app.wait(180);
  const y = app.layout("id:studio-preview").y;
  await app.press("id:studio-edit"); await app.press("id:studio-read"); await app.wait(180);
  if (y >= 0 || Math.abs(y - app.layout("id:studio-preview").y) > 1) throw new Error("Reading offset lost");
  console.log("TRIAL preview y", y);
`, true);

const mixed = join(data, "mixed.maomi");
const longNote = JSON.parse(saved);
longNote.doc.content = Array.from({ length: 12 }, () => blocks).flat();
writeFileSync(mixed, JSON.stringify(longNote, null, 2));
console.log("TRIAL mixed bytes", readFileSync(mixed).length);
run("mixed", mixed, `
  const begin = Date.now(); await app.press("id:studio-open"); await app.waitFor("mixed.maomi");
  const opened = Date.now();
  await app.type("id:studio-note", "新稿"); await app.paste("id:studio-note", { text: "记录" });
  const typed = Date.now(); await app.keyboard.press("mod+f"); await app.type("id:studio-query","远山");
  await app.waitFor("匹配 12"); const found = Date.now();
  for (let i = 0; i < 5; i++) await app.press("id:studio-next");
  console.log("TRIAL mixed ms: open", opened - begin, "type/paste", typed - opened, "search", found - typed,
    "5 jumps", Date.now() - found);
`, true);

const long = join(data, "large.ts");
writeFileSync(long, Array.from({ length: 10000 }, (_, i) => 'const note' + i + ' = "山谷";\n').join(""));
run("long", long, `
  const begin = Date.now(); await app.press("id:studio-open"); await app.waitFor("large.ts");
  const opened = Date.now(); await app.type("id:studio-code", "// 中文");
  const typed = Date.now();
  for (let i = 0; i < 10; i++) await app.keyboard.press("pagedown");
  console.log("TRIAL ms: open", opened - begin, "type", typed - opened, "10 pages", Date.now() - typed);
`);

// The first key after switching must reach the editor without a click or selector-based focus.
const editedSource = join(data, "switch.ts");
const editedNote = join(data, "switch.maomi");
const lines = Array.from({ length: 4 }, (_, i) => "const 记录" + i + " = " + i + ";\n");
const labels = lines.map((_, i) => "v" + i + "·稿 ");
run("switching", [long, mixed], `
  await app.press("id:studio-open"); await app.waitFor("large.ts");
  await app.press("id:studio-open"); await app.waitFor("mixed.maomi");
  const lines = ${JSON.stringify(lines)};
  const labels = ${JSON.stringify(labels)};
  const begin = Date.now();
  for (let i = 0; i < lines.length; i++) {
    await app.press("id:document-large.ts");
    await app.keyboard.press(lines[i][0]);
    await app.paste("id:studio-code", { text: lines[i].slice(1) });
    await app.press("id:document-mixed.maomi");
    await app.keyboard.press(labels[i][0]);
    await app.paste("id:studio-note", { text: labels[i].slice(1) });
  }
  console.log("TRIAL 4 switch and edit cycles ms", Date.now() - begin);
  async function inspect(kind, selector, theme, other) {
    await app.keyboard.press("mod+s"); await app.waitFor("已保存并核对");
    for (let i = 0; i < 10; i++) await app.keyboard.press("shift+left");
    await app.screenshot(kind + "-selection-" + theme + ".png");
    await app.press("id:editor-theme");
    await app.screenshot(kind + "-selection-" + other + ".png");
    const start = Date.now();
    for (let i = 0; i < 10; i++) await app.scroll(selector, 240);
    console.log("TRIAL", kind, "10 scrolls ms", Date.now() - start);
    await app.screenshot(kind + "-scrolled.png");
  }
  await app.press("id:document-large.ts");
  await inspect("source", "id:studio-code", "light", "dark");
  await app.press("id:document-mixed.maomi");
  await inspect("rich", "id:studio-note", "dark", "light");
`, false, [editedSource, editedNote]);
assert.equal(readFileSync(editedSource, "utf8"), lines.join("") + readFileSync(long, "utf8"));
const expectedNote = JSON.parse(readFileSync(mixed, "utf8"));
const title = expectedNote.doc.content[0].content[0];
title.text = labels.join("") + title.text;
assert.deepEqual(JSON.parse(readFileSync(editedNote, "utf8")), expectedNote);
