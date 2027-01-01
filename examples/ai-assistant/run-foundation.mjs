// Build a separate, opt-in macOS consumer. The offline example never receives process access.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, rmSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const repo = join(here, "..", "..");
const verify = process.argv.includes("--verify");
if (process.platform !== "darwin") throw Error("Apple Foundation Models requires macOS. Run nsh run in examples/ai-assistant for offline mode.");
mkdirSync(join(repo, "output"), { recursive: true });
const dir = mkdtempSync(join(repo, "output", ".foundation-"));
const executable = join(dir, "MaomiFoundation");
console.log(dir);
function run(cmd, ...args) {
  const trial = verify && args[0] === "test";
  const result = spawnSync(cmd, args, { cwd: dir, encoding: "utf8", stdio: trial ? "pipe" : "inherit", maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (trial) {
    const log = result.stdout + result.stderr;
    writeFileSync(join(dir, "trial.log"), log);
    for (const line of log.split("\n")) if (/TRIAL|✗|✓/.test(line)) console.log(line.slice(0, 750));
    if (result.status) console.error(log.slice(-2600));
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run("swiftc", "-parse-as-library", join(here, "FoundationBridge.swift"), "-o", executable);
const manifest = JSON.parse(readFileSync(join(here, "nsh.json"), "utf8"));
manifest.id += ".device";
manifest.capabilities = { windows: true, picker: true, process: { execute: [executable] } };
writeFileSync(join(dir, "nsh.json"), JSON.stringify(manifest, null, 2));
for (const file of ["Studio.tsx", "fixture.ts", "foundation.ts", "tsconfig.json"]) copyFileSync(join(here, file), join(dir, file));
const styles = join(here, "Studio.css.ts");
if (existsSync(styles)) copyFileSync(styles, join(dir, "Studio.css.ts"));
writeFileSync(join(dir, "App.tsx"), `
import { mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { Studio } from "./Studio";
import { foundationProfile } from "./foundation";
mount(() => (
  <Window id="main" title="Maomi AI Studio" defaultSize={{ width: 1160, height: 820 }}>
    <Studio floating serviceName="Apple 本机" live={foundationProfile(${JSON.stringify(executable)})} />
  </Window>
));
`);
if (verify) {
  copyFileSync(join(here, ".tests", "device.steps.tsx"), join(dir, "device.test.tsx"));
  // A subsequent offline "nsh test" must never discover an opt-in service test.
  process.on("exit", () => rmSync(join(dir, "device.test.tsx"), { force: true }));
  run("nsh", "check");
  run("nsh", "test", "--target", "macos", "--headless", "--verbose", "device.test.tsx");
} else {
  run("nsh", "check");
  run("nsh", "run");
}
