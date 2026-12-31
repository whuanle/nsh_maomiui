// Add the checked-in helper build to this process tree's PATH only.
import { spawnSync } from "node:child_process";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL(".", import.meta.url));
const target = join(cwd, "pty", "target");
function run(command, args, env = process.env) {
  const { error, status } = spawnSync(command, args, { cwd, env, stdio: "inherit" });
  if (error) throw error;
  if (status !== 0) process.exit(status ?? 1);
}

run("cargo", ["build", "--locked", "--manifest-path", "pty/Cargo.toml", "--target-dir", target]);
if (process.argv[2] === "--verify") {
  run(process.execPath, ["verify.mjs", join(target, "debug", process.platform === "win32" ? "maomi-pty.exe" : "maomi-pty")]);
} else {
  const env = { ...process.env, PATH: join(target, "debug") + delimiter + process.env.PATH, MAOMI_PTY_READY: "1" };
  if (process.argv[2] === "--verify-ui") run(process.execPath, ["verify-ui.mjs"], env);
  else run("nsh", process.argv.length > 2 ? process.argv.slice(2) : ["run"], env);
}
