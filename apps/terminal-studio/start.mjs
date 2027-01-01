// Reuse the example's Cargo build, temporary PATH and PTY marker. Keep process permissions out of App.tsx.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const file = path => fileURLToPath(new URL(path, import.meta.url));
const mode = process.argv[2];
if (mode && mode !== "--test") throw Error("Usage: node apps/terminal-studio/start.mjs [--test]");
const target = { darwin: "macos", win32: "windows", linux: "linux" }[process.platform];
if (!target) throw Error("A desktop NSH host is required");
const args = mode === "--test" ? ["test", "--target", target, "--headless"] : ["run"];
const result = spawnSync(process.execPath, [
  file("../../examples/terminal/launch.mjs"), ...args, file("./shell/App.tsx"),
], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
