// The automated run substitutes file-picking paths only. All reads and writes go through NSH.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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
copyFileSync(join(repo, "theme.json"), join(dir, "theme.json"));
copyFileSync(join(repo, "cases/editor-studio.tsx"), join(dir, "studio.tsx"));
const code = join(data, "greeting.ts");
const note = join(data, "brief.maomi");
copyFileSync(join(repo, "tests/editor-data/greeting.ts"), code);
const original = readFileSync(code, "utf8");
const picture = readFileSync(join(repo, "cases/media/dawn.png")).toString("base64");
function run(name, path, steps, dark = false) {
  writeFileSync(join(dir, "App.tsx"), `
    import { mount, setColorScheme } from "nsh";
    import { readFile, writeFile } from "fs/promises";
    import { Window } from "maomi-ui/platform";
    import { EditorStudio } from "./studio";
    const pick = async () => ${JSON.stringify(path)};
    const files = { read: readFile, write: writeFile, open: pick, save: pick };
    setColorScheme("${dark ? "dark" : "light"}");
    mount(() => <Window id="main" defaultSize={{width: 940, height: 680}}><EditorStudio files={files}/></Window>);
  `);
  const args = ["test", "--headless", "--target", target, "App.tsx"];
  if (name === "long") args.splice(1, 0, "--fps", "--verbose");
  const result = spawnSync("nsh", args, {
    cwd: dir, input: steps + '\nawait app.wait(180); await app.screenshot("' + name + '.png");',
    encoding: "utf8", timeout: 90000, maxBuffer: 8192 * 1024,
  });
  if (result.error) throw result.error;
  const log = result.stdout + result.stderr;
  writeFileSync(join(dir, name + ".log"), log);
  console.log(name, log.split("\n").filter(line => /TRIAL|fps|passed|failed/.test(line)).slice(-12).join("\n"));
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
  await app.press("id:studio-rich"); await app.type("id:studio-note","清晨的山谷");
  await app.keyboard.press("mod+a"); await app.press("id:studio-bold"); await app.press("id:studio-heading");
  await app.keyboard.press("right"); await app.keyboard.press("enter");
  await app.type("id:studio-note","山脊亮起来的时候，薄雾还留在林间。");
  await app.keyboard.press("enter");
  app.onPick(() => [{ name: "dawn.png", type: "image/png", data: new Uint8Array(Buffer.from("${picture}", "base64")) }]);
  await app.press("id:studio-image"); await app.wait(150); await app.keyboard.press("enter");
  await app.press("id:studio-table"); await app.type("id:studio-note", "地点");
  await app.keyboard.press("tab"); await app.type("id:studio-note", "时间");
  await app.keyboard.press("tab"); await app.type("id:studio-note", "天气");
  await app.press("id:studio-save"); await app.waitFor("已保存并核对");
`);
const saved = readFileSync(note, "utf8");
assert.equal(JSON.parse(saved).version, 1);
for (const part of ["清晨的山谷", "heading", "bold", "table", "image", "dawn.png", "data:image/png;base64,"]) assert.ok(saved.includes(part), part);
run("restored", note, `
  await app.press("id:studio-open"); await app.waitFor("brief.maomi"); await app.waitFor("清晨的山谷");
  if (app.spanStyle("id:studio-note >> text:清晨的山谷").fontWeight !== 700) throw new Error("Bold lost");
  await app.press("id:studio-save"); await app.waitFor("已保存并核对");
`);
assert.deepEqual(JSON.parse(readFileSync(note, "utf8")), JSON.parse(saved));
const long = join(data, "large.ts");
writeFileSync(long, Array.from({ length: 10000 }, (_, i) => 'const note' + i + ' = "山谷";\n').join(""));
run("long", long, `
  const begin = Date.now(); await app.press("id:studio-open"); await app.waitFor("large.ts");
  const opened = Date.now(); await app.type("id:studio-code", "// 中文");
  const typed = Date.now();
  for (let i = 0; i < 10; i++) await app.keyboard.press("pagedown");
  console.log("TRIAL ms: open", opened - begin, "type", typed - opened, "10 pages", Date.now() - typed);
`);
