// Read only the virtual clipboard of a headless NSH instance. Compile the
// copied examples without importing the Gallery or its source registry.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const target = { darwin: "macos", linux: "linux", win32: "windows" }[process.platform];
const output = join(repo, "output");
mkdirSync(output, { recursive: true });
const dir = mkdtempSync(join(output, "motion-snippets-"));
console.log(dir);
const transfer = process.argv.includes("--transfer");
const registry = transfer ? readFileSync(join(repo, "apps/desktop-studio/Catalog.ts"), "utf8") :
  readFileSync(join(repo, "cases/desktop-motion.tsx"), "utf8").split("const desktopEffects = [")[1].split("] as const;")[0];
const keys = [...registry.matchAll(transfer ? /^  \["([A-Z][a-zA-Z]+)",/gm : /\["([a-z]+)",/g)].map(match => match[1]);
assert.equal(new Set(keys).size, transfer ? 73 : 36);
assert.equal(keys.length, new Set(keys).size);
function run(cwd, stage, args, input) {
  const res = spawnSync("nsh", args, { cwd, encoding: "utf8", input, timeout: 120000 });
  const log = res.stdout + res.stderr;
  writeFileSync(join(dir, stage + ".log"), log);
  if (res.error) throw res.error;
  assert.equal(res.status, 0, log.slice(-1500));
  return log;
}
const collected = transfer ? run(repo, "capture", ["test", "--offline", "apps/desktop-studio/App.tsx"], `
await app.setViewport(1620, ${Math.ceil(keys.length / 9) * 208 + 170});
if (app.enabled("id:motion-toggle")) await app.press("id:motion-toggle");
for (const key of ${JSON.stringify(keys)}) {
  const previous = app.clipboard();
  await app.press("id:code-" + key);
  await app.waitFor("id:source-text");
  await app.press("id:detail-replay");
  if (app.clipboard() !== previous) throw Error("Unexpected clipboard write by " + key);
  await app.press("id:detail-copy");
  await app.waitUntil(() => !!app.clipboard() && app.clipboard() !== previous);
  if (app.clipboard() !== app.texts("id:source-text")[0]) throw Error("Preview differs from clipboard for " + key);
  console.log("SNIPPET " + key + " " + Buffer.from(app.clipboard()).toString("base64"));
  await app.press("id:detail-close");
}
`) : run(repo, "capture", ["test", "--offline", "cases/desktop-studio-case.tsx"], `
await app.setViewport(1920, 960);
await app.press("紧凑密度");
await app.press("id:desktop-tab-2");
for (const key of ${JSON.stringify(keys)}) {
  const previous = app.clipboard();
  await app.press("id:play-" + key);
  if (app.clipboard() !== previous) throw Error("Unexpected clipboard write by " + key);
  await app.press("id:copy-" + key);
  await app.waitUntil(() => !!app.clipboard() && app.clipboard() !== previous);
  console.log("SNIPPET " + key + " " + Buffer.from(app.clipboard()).toString("base64"));
  await app.press("id:reset-" + key);
}
`);
const copied = new Map([...collected.matchAll(/SNIPPET ([a-zA-Z]+) ([a-zA-Z0-9+/=]+)/g)].map(([, name, body]) =>
  [name, Buffer.from(body, "base64").toString()]));
assert.deepEqual([...copied.keys()], keys);
const project = transfer ? join(repo, "apps/desktop-studio") : repo;
const manifest = JSON.parse(readFileSync(join(project, "nsh.json"), "utf8"));
const dependencies = Object.fromEntries(["maomi-ui", "maomi-ui-designs"].map(pkg => [pkg,
  { ...manifest.dependencies[pkg], path: relative(dir, join(project, manifest.dependencies[pkg].path)).replaceAll("\\", "/") }]));
writeFileSync(join(dir, "nsh.json"), JSON.stringify({ id: "org.maomi.samples", name: "Desktop effects", version: "1.0.0",
  build: 1, theme: "theme.json", entry: "App.tsx", dependencies }));
copyFileSync(join(project, "theme.json"), join(dir, "theme.json"));
writeFileSync(join(dir, "tsconfig.json"), JSON.stringify({ extends: "./.nsh/tsconfig.json", include: ["*.tsx"] }));
const imports = keys.map((key, i) => {
  const code = copied.get(key);
  assert.match(code, /export function Example\(/);
  assert.doesNotMatch(code, /from ["']\./);
  writeFileSync(join(dir, key + ".tsx"), code);
  return 'import { Example as Part' + i + ' } from "./' + key + '";';
});
writeFileSync(join(dir, "App.tsx"), 'import { mount, View, Scroll } from "nsh";\n' + imports.join("\n") +
  '\nmount(() => <Scroll style={{flex:1}}><View style={{flexDirection:"row", flexWrap:"wrap"}}>\n' +
  keys.map((key, i) => '<View testID="' + key + '" style={{width:"16.66%", padding:12}}><Part' + i + ' /></View>').join("\n") +
  '\n</View></Scroll>);\n');
run(dir, "check", ["check", "--offline"]);
run(dir, "build", ["build", "--release", "--offline"]);
run(dir, "replay", ["test", "--target", target, "--headless", "--offline", "App.tsx"],
  `await app.setViewport(1600, 960);
for (const key of ${JSON.stringify(keys)}) {
  await app.waitFor("id:" + key);
  if (!(app.layout("id:" + key).height > 24)) throw Error("Empty sample " + key);
}
await app.screenshot("examples.png");`);
console.log("Verified", keys.length, "copied examples with", Object.keys(dependencies), "on", target);
