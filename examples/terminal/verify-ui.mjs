// Run only against a test instance. The PTY commands print their own PIDs.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as sleep } from "node:timers/promises";

if (process.platform !== "darwin") throw Error("This suite requires AppKit, zsh and stty");
const root = mkdtempSync(join(tmpdir(), "maomi-shell-"));
const children = [];
const gone = pid => {
  try { process.kill(pid, 0); return false; }
  catch (error) { if (error.code === "ESRCH") return true; throw error; }
};
let paneClosed = false;
function observe(line) {
  console.log(line);
  const owned = line.match(/OWNED_PIDS (\d+):(\d+):(\d+)/);
  if (owned) children.push(owned.slice(1).map(Number));
  if (line.includes("PANE_RELEASED")) paneClosed = children.length === 1 && children[0].every(gone);
}
try {
  for (const pane of ["left", "right"]) {
    mkdirSync(join(root, pane));
    writeFileSync(join(root, pane, pane + ".marker"), "");
  }
  const app = spawn("nsh", ["test", "--target", "macos", "--headless", "App.tsx"]);
  const quoted = "'" + root.replaceAll("'", "'\\''") + "'";
  app.stdin.end(readFileSync("lifecycle.steps", "utf8").replace("__TEST_FOLDER__", () => JSON.stringify(quoted)));
  for (const input of [app.stdout, app.stderr]) createInterface({ input }).on("line", observe);
  const [code] = await once(app, "close");
  await sleep(600);
  const remaining = children.flat().filter(pid => !gone(pid));
  console.log("PTY_DISPOSAL", { paneClosed, observed: children.length * 3, remaining: remaining.length });
  if (code !== 0 || !paneClosed || children.length !== 2 || remaining.length) process.exitCode = 1;
} finally {
  rmSync(root, { recursive: true, force: true });
}
