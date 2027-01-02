// Only the file chooser is substituted. Both app processes use real NSH file operations.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import assert from "node:assert/strict";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const root = join(repo, "output");
mkdirSync(root, { recursive: true });
const dir = mkdtempSync(join(root, "theme-"));
const data = join(dir, "data");
mkdirSync(data);
const manifest = JSON.parse(readFileSync(join(repo, "nsh.json"), "utf8"));
const target = { darwin: "macos", win32: "windows" }[process.platform] ?? "linux";
const project = (name, deps) => {
  const cwd = join(dir, name);
  mkdirSync(cwd);
  const dependencies = Object.fromEntries(deps.map(name => [name,
    { ...manifest.dependencies[name], path: "../../../" + manifest.dependencies[name].path }]));
  writeFileSync(join(cwd, "nsh.json"), JSON.stringify({
    id: "org.maomi.theme." + name, name: "Maomi Theme", entry: "App.tsx", version: "1.0.0", build: 1, dependencies,
    theme: "theme.json", capabilities: { windows: true, fs: { read: [data], write: [data] } },
  }));
  const files = ["theme.json", "cases/theme-project.ts", "cases/theme-components.ts", "cases/project-theme.tsx"];
  if (name === "studio") files.push("apps/theme-studio/theme-styles.tsx", "apps/theme-studio/theme-palette.ts", "apps/theme-studio/theme-colors.tsx", "apps/theme-studio/theme-studio.tsx", "apps/theme-studio/theme-components.tsx", "apps/theme-studio/theme-session.ts", "apps/theme-studio/theme-preview.tsx",
    "apps/theme-studio/theme-inputs.tsx", "cases/glass-lens.tsx", "apps/theme-studio/media/vista-1.jpg", "apps/theme-studio/media/vista-2.jpg");
  if (name === "studio") {
    for (const file of files.filter(file => file.endsWith(".tsx") && file !== "cases/project-theme.tsx")) {
      files.push(file.replace(/\.tsx$/, ".css"), file.replace(/\.tsx$/, ".css.ts"));
    }
  }
  for (const file of files) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    copyFileSync(join(repo, file), join(cwd, file));
  }
  return cwd;
};
const consumer = project("consumer", ["maomi-ui", "maomi-ui-designs"]);
const studio = project("studio", ["maomi-ui", "maomi-ui-designs", "maomi-ui-shader"]);

function run(cwd, name, code, steps) {
  writeFileSync(join(cwd, "App.tsx"), code);
  const args = ["test", "--headless", "--target", target, "App.tsx"];
  const result = spawnSync("nsh", args, { cwd, input: steps + '\nawait app.wait(250); await app.screenshot("' + name + '.png");',
    encoding: "utf8", timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
  if (result.error) throw result.error;
  const log = result.stdout + result.stderr;
  writeFileSync(join(dir, name + ".log"), log);
  console.log(name, log.split("\n").filter(line => /TRIAL|passed|failed/.test(line)).slice(-6).join("\n"));
  assert.equal(result.status, 0, log.slice(-1600));
}
console.log(dir);
const studioCode = `
import { mount, Scroll } from "nsh";
import { Window } from "maomi-ui/platform";
import { ThemeStudio } from "./apps/theme-studio/theme-studio";
const folder = ${JSON.stringify(data + "/")};
const files = { save: async (name: string) => folder + name, open: async () => folder + "maomi.json" };
mount(() => <Window id="main" defaultSize={{width:1120,height:920}}>
  <Scroll style={{flex:1}} contentStyle={{padding:24}}><ThemeStudio files={files}/></Scroll>
</Window>);`;
run(studio, "edit", studioCode, `
await app.waitFor("id:theme-section-color");
await app.press("id:theme-new-macos");
await app.press("id:theme-color-2");
await app.press("id:theme-mode-dark");
await app.press("id:theme-color-1");
await app.press("id:theme-section-override");
await app.type("id:theme-override-value","");
await app.keyboard.press("up");
await app.keyboard.press("enter");
await app.press("id:theme-section-glass");
await app.press("id:theme-glass-dialog");
await app.press("id:theme-section-gradient");
await app.press("id:theme-stop-color-4");
await app.press("id:theme-section-motion");
await app.type("id:theme-speed-value", "");
await app.keyboard.press("up");
await app.keyboard.press("enter");
await app.press("id:theme-save");
await app.waitFor("已保存");
await app.press("id:theme-section-file");
for (const key of ["patch","native","full"]) {
  await app.press("id:theme-output-" + key);
  await app.press("id:theme-export");
  await app.waitFor("导出成功");
  await app.wait(300);
}
`);
const file = name => JSON.parse(readFileSync(join(data, name), "utf8"));
const full = file("maomi.json");
const patch = file("maomi.patch.json");
assert.equal(full.values.design.glassDialog, true);
assert.equal(full.values.design.overrides.Dialog.radius, 17);
assert.equal(full.values.design.speed, 1.25);
assert.equal(full.values.design.stops[1].color.toLowerCase(), "#c87812");
assert.equal(full.values.theme.cssVars.light.primary.toLowerCase(), "#7845c9");
assert.equal(full.values.theme.cssVars.dark.primary.toLowerCase(), "#57745e");
assert.deepEqual(file("theme.json"), full.values.theme);
assert.equal(patch.values.theme.cssVars.light.foreground, undefined);
run(studio, "import", studioCode, `
await app.waitFor("id:draft-values");
console.log("TRIAL isolated initial",app.texts("id:draft-values"));
await app.press("id:theme-new-fluent");
await app.press("id:theme-section-file");
await app.press("id:theme-open");
await app.waitFor("id:theme-conflicts");
await app.press("id:theme-replace");
await app.press("id:theme-apply");
await app.waitFor("已导入");
if (!app.texts("id:draft-values")[0].includes("Dialog 17 px")) throw Error("Dialog override lost");
await app.press("id:theme-output-full");
if (!app.value("id:theme-output").includes("#c87812")) throw Error("Stop lost");
`);
for (const [key, name] of [["patch", "maomi.patch.json"], ["full", "maomi.json"]]) {
  copyFileSync(join(data, name), join(consumer, "design.json"));
  const code = `
import { mount, signal, Text, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { Button, Dialog, useTheme } from "maomi-ui";
import { importProject, newProject } from "./cases/theme-project";
import { ProjectTheme } from "./cases/project-theme";
import document from "./design.json";
const base = newProject("macos");
base.theme.cssVars.light["company"] = "#204060";
const project = importProject(JSON.stringify(document), base, "${key === "full" ? "replace" : "merge"}");
function Screen() {
  const theme = useTheme();
  const open = signal(false);
  return <View style={{gap:14,padding:32,flex:1,backgroundColor:theme.tokens.canvas}}>
    <Text testID="state" style={{color:theme.tokens.text}}>{String(theme.transitions.enter)+" / "+String(project.theme.cssVars.light.company)}</Text>
    <Button testID="button" label="Open" onPress={() => open.set(true)} />
    <Button testID="mode" label="Dark" onPress={() => change(true)} />
    <Dialog title="Maomi" testID="dialog" open={open()} onOpenChange={open.set} />
  </View>;
}
const dark = signal(false);
const change = (v:boolean) => dark.set(v);
mount(() => <Window id="main" defaultSize={{width:600,height:460}}>
  <ProjectTheme project={project} mode={dark() ? "dark" : "light"}><Screen /></ProjectTheme>
</Window>);`;
  run(consumer, key, code, `
await app.waitFor("id:button");
const state = app.texts("id:state")[0];
console.log("TRIAL",state);
if (state !== "208 / ${key === "patch" ? "#204060" : "undefined"}") throw Error("wrong transition or token");
for (const color of ["#7845c9ff","#57745eff"]) {
  const style = app.viewStyle("id:button");
  if (style.backgroundColor !== color || style.cornerRadii[0] !== 8) throw Error("Button style "+JSON.stringify(style));
  if (color === "#7845c9ff") await app.press("id:mode");
}
await app.press("id:button");
await app.waitFor("id:dialog-glass");
if (app.viewStyle("id:dialog-glass").cornerRadii[0] !== 17) throw Error("Dialog corner lost");
`);
}
