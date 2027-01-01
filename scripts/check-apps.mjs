// Check each NSH manifest in isolation. The workbench depends on all nine packages and can mask missing imports.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { demos, matches } from "../apps/catalog.ts";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const target = process.argv[2] ?? "headless";
assert(["headless", "macos", "windows", "linux"].includes(target), "Use headless, macos, windows or linux");
const read = path => readFileSync(path, "utf8");
const manifest = dir => JSON.parse(read(dir + "/nsh.json"));
const packages = manifest(".").dependencies;
const entries = new Set();
const ids = new Set();
const projects = new Set(["apps", "apps/terminal-studio/shell", "examples/video"]);
for (const demo of demos) {
  assert(!entries.has(demo.entry) && !ids.has(demo.id), "Duplicate demo " + demo.id);
  entries.add(demo.entry);
  ids.add(demo.id);
  assert(existsSync("apps/previews/" + demo.id + ".jpg"), "Missing preview " + demo.id);
  assert(matches(demo, demo.module) && matches(demo, demo.name), "Search failed for " + demo.id);
  if (demo.issue) assert.deepEqual(demos.filter(item => matches(item, "#" + demo.issue)), [demo]);
  if (demo.entry.endsWith(".tsx")) {
    assert(existsSync(demo.entry));
    continue;
  }
  projects.add(demo.entry);
  const app = manifest(demo.entry);
  assert.equal(app.name, demo.name);
  assert(app.dependencies[demo.module.split("/")[0]], "Missing dependency for " + demo.name);
  assert(!app.capabilities?.process?.execute, "Keep process execution in a separate opt-in project");
}
for (const dir of readdirSync("apps").filter(name => name.endsWith("-studio"))) {
  assert(entries.has("apps/" + dir), "Missing catalogue entry for " + dir);
}
for (const pkg of Object.keys(packages)) {
  assert(demos.some(d => d.module.split("/")[0] === pkg), "No desktop example for " + pkg);
}

const appIds = new Set();
function nsh(args, input) {
  execFileSync("nsh", args, { stdio: [input ? "pipe" : "ignore", "inherit", "inherit"], input });
}
for (const dir of projects) {
  const app = manifest(dir);
  assert(!appIds.has(app.id), "Application id collision " + app.id);
  appIds.add(app.id);
  for (const [name, dep] of Object.entries(app.dependencies)) {
    assert.equal(resolve(dir, dep.path), resolve(packages[name].path));
    assert.equal(dep.version, packages[name].version);
  }
  nsh(["check", dir]);
  nsh(["build", "--release", dir, "-o", dir + "/.nsh/studio-check"]);
  const steps = dir + "/" + (target === "headless" && existsSync(dir + "/headless.steps") ? "headless" : "smoke") + ".steps";
  // The PTY and FFmpeg integrations use their own explicit launchers.
  if ((dir === "apps" || entries.has(dir)) && existsSync(steps)) {
    const options = target === "headless" ? [] : ["--target", target, "--headless"];
    nsh(["test", ...options, dir + "/" + app.entry], read(steps));
  }
}
console.log(demos.length + " desktop examples, " + appIds.size + " checked manifests, " + target);
