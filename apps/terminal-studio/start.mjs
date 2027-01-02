// Reuse the example's Cargo build, temporary PATH and PTY marker. Keep process permissions out of App.tsx.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const file = path => fileURLToPath(new URL(path, import.meta.url));
const mode = process.argv[2];
if (mode && !["--test", "--verify"].includes(mode)) throw Error("Usage: node apps/terminal-studio/start.mjs [--test|--verify]");
const target = { darwin: "macos", win32: "windows", linux: "linux" }[process.platform];
if (!target) throw Error("A desktop NSH host is required");
const launch = file("../../examples/terminal/launch.mjs");
const test = [launch, "test", "--target", target, "--headless", file("./shell/App.tsx")];

if (mode === "--verify") {
  const run = (command, args, input) => execFileSync(command, args, {
    cwd: file("../../"), input, stdio: [input ? "pipe" : "ignore", "inherit", "inherit"],
  });
  run("nsh", ["check", "apps/terminal-studio/shell"]);
  run("nsh", ["test", "tests/terminal-shell.test.tsx", "tests/terminal-studio.test.tsx"]);
  run("cargo", ["test", "--locked", "--manifest-path", "examples/terminal/pty/Cargo.toml"]);
  run(process.execPath, [launch, "--verify"]);
  run(process.execPath, test, readFileSync(file("./shell/smoke.steps")));
  if (target === "macos") {
    const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
    const demo = [process.execPath, file("./demo-colors.mjs")].map(quote).join(" ");
    const colors = readFileSync(file("./shell/colors.steps"), "utf8");
    run(process.execPath, test, colors.replace("__DEMO__", () => JSON.stringify(demo)));
    run(process.execPath, test, readFileSync(file("./shell/resize.steps")));
    run(process.execPath, test, readFileSync(file("./shell/interrupt.steps")));
    run(process.execPath, [file("./verify-ssh.mjs")]);
  } else console.log("Skipped macOS-specific resize and OpenSSH loopback tests.");
} else {
  const args = mode === "--test" ? test : [launch, "run", file("./shell/App.tsx")];
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
