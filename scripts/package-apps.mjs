// Bundle each entry independently. An installed catalogue opens programs in the folder the user chooses.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { demos } from "../apps/catalog.ts";
import { projects as appProjects } from "../apps/projects.ts";

const target = process.argv[2];
if (!["windows", "macos"].includes(target)) throw Error("Usage: node scripts/package-apps.mjs windows|macos");
const mac = target === "macos";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
mkdirSync("output", { recursive: true });
const work = mkdtempSync("output/studio-" + target + "-");
const files = join(work, "Maomi Studio");
const stage = join(work, "source");
const temp = join(work, "build");
mkdirSync(files);
mkdirSync(stage);
const run = (command, ...args) => execFileSync(command, args, { stdio: "inherit" });
const read = path => readFileSync(path, "utf8");

function bundle(name, entry, options = []) {
  run("nsh", "package", "--target", target, ...(mac ? ["--sign", "-"] : []), "--name", name,
    ...options, "-o", temp, entry);
  const file = name + (mac ? ".app" : "");
  const destination = join(files, file);
  renameSync(join(temp, file), destination);
  if (mac) run("codesign", "--verify", "--deep", "--strict", destination);
  else if (!existsSync(join(destination, name + ".exe"))) throw Error("Missing " + name + ".exe");
  rmSync(temp, { recursive: true, force: true });
}

// Stage only the catalogue UI and its static assets. Packaged builds have no 'nsh' execution grant.
const manifest = JSON.parse(read("apps/nsh.json"));
delete manifest.capabilities.process;
manifest.capabilities.picker = true;
manifest.entry = "Installed.tsx";
manifest.theme = "theme.json";
manifest.dependencies["maomi-ui"].path = relative(stage, "src/framework").replaceAll("\\", "/");
writeFileSync(join(stage, "nsh.json"), JSON.stringify(manifest, null, 2));
copyFileSync("theme.json", join(stage, "theme.json"));
for (const file of ["catalog.ts", "Studio.tsx", "Installed.tsx", "icon.svg", "assets.ts", "tsconfig.json",
  ...Array.from(read("apps/assets.ts").matchAll(/from "\.\/([^"?]+)(?:\?url)?"/g), match => match[1])]) {
  const dest = join(stage, file);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join("apps", file), dest);
}
run("nsh", "check", stage);
bundle(manifest.name, stage);
rmSync(stage, { recursive: true, force: true });

for (const demo of demos) {
  const { entry } = appProjects[demo.id];
  const flags = entry.endsWith(".tsx") ? ["--id", "org.maomi." + demo.id] : [];
  if (existsSync("apps/icons/" + demo.id + ".svg")) flags.push("--icon", "apps/icons/" + demo.id + ".svg");
  bundle(demo.name, entry, flags);
}
const program = name => mac ? name + ".app" : name + "\\" + name + ".exe";
writeFileSync(join(files, "README.txt"), [
  "Maomi Studio", "", "请完整解压，保留所有应用的目录结构。",
  "打开 " + program("Maomi Studio") + "，首次启动案例时，选择包含本文件的 Maomi Studio 文件夹。",
  "也可以直接双击下列应用。",
  "", ...demos.map(d => d.title + "    " + program(d.name)), "",
].join("\r\n"));
console.log("Maomi Studio • " + demos.length + " apps • " + files);
