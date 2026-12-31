// Exercise only helper processes created here. No system-wide process search or cleanup.
import { spawn } from "node:child_process";
import { strict as assert } from "node:assert";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const root = mkdtempSync(join(tmpdir(), "maomi-pty-"));
const windows = process.platform === "win32";
const executable = process.argv[2];
const children = [];
async function until(probe, why, timeout = 3000) {
  const end = Date.now() + timeout;
  while (!probe()) {
    if (Date.now() > end) throw Error(why);
    await sleep(20);
  }
}

function start(folder) {
  const cwd = join(root, folder);
  mkdirSync(cwd);
  const helper = spawn(executable, ["90", "22"], { cwd });
  children.push(helper);
  let output = "";
  let stderr = "";
  helper.stdout.setEncoding("utf8").on("data", data => { output += data; });
  helper.stderr.setEncoding("utf8").on("data", data => { stderr += data; });
  const exit = new Promise((resolve, reject) => {
    helper.once("error", reject);
    helper.once("close", code => resolve(code));
  });
  async function wait(pattern) {
    await until(() => pattern.test(output), "No PTY result for " + pattern + " in " + folder);
    return output.match(pattern);
  }
  const send = data => helper.stdin.write(JSON.stringify(data) + "\n");
  const run = command => send({ data: command + "\r" });
  async function stop(code = 0) {
    helper.stdin.end();
    await until(() => helper.exitCode !== null, "Helper did not stop");
    assert.equal(await exit, code);
    assert.equal(stderr, "");
  }
  return { helper, wait, run, stop, send, exit, text: () => output };
}

function alive(pid) {
  try { process.kill(pid, 0); return true; }
  catch (error) { if (error.code === "ESRCH") return false; throw error; }
}

async function checkJob(ignoreHangup, hostClose = false) {
  const pane = start(hostClose ? "host" : ignoreHangup ? "hup" : "normal");
  pane.run("printf 'OWNER=%s/%s\\n' \"$PPID\" \"$$\"");
  const [, parent, shell] = await pane.wait(/OWNER=(\d+)\/(\d+)/);
  assert.equal(Number(parent), pane.helper.pid);
  pane.run("/bin/sh -c '" + (ignoreHangup ? 'trap "" HUP TERM; ' : "") + 'printf "JOB=%s\\n" "$$"; exec sleep 6' + "'");
  const job = Number((await pane.wait(/JOB=(\d+)/))[1]);
  assert.ok(alive(job) && alive(Number(shell)));
  const before = Date.now();
  if (hostClose) {
    pane.helper.kill("SIGTERM");
    await until(() => pane.helper.exitCode !== null, "Helper ignored host termination");
    assert.equal(await pane.exit, 0);
  } else await pane.stop();
  await until(() => !alive(job) && !alive(Number(shell)), "Child remained after EOF, ignoreHangup=" + ignoreHangup, 1200);
  console.log("PTY_RELEASE", { ignoreHangup, hostClose, milliseconds: Date.now() - before, remaining: 0 });
}

try {
  const a = start("left");
  const b = start("right");
  if (windows) {
    for (const pane of [a, b]) {
      pane.run("chcp 65001");
      pane.run("echo CWD=%CD%");
    }
    await a.wait(/CWD=.*left/i);
    await b.wait(/CWD=.*right/i);
    a.run("echo 中文宽字");
    await a.wait(/中文宽字/);
    a.run("exit 9");
  } else {
    for (const pane of [a, b]) pane.run("printf 'CWD=%s\\n' \"$PWD\"; stty size");
    await a.wait(/CWD=.*left/);
    await b.wait(/CWD=.*right/);
    await a.wait(/22 90/);
    b.send({ cols: 113, rows: 31 });
    b.run("stty size");
    await b.wait(/31 113/);
    a.run("printf 'UNICODE=%s\\n' '中文🐱宽字'");
    await a.wait(/UNICODE=中文🐱宽字/);
    a.run("exit 9");
  }
  await until(() => a.helper.exitCode !== null, "No exit event");
  assert.equal(await a.exit, 9);
  assert.ok(!b.text().includes("中文"));
  b.run(windows ? "echo LAST=%CD%" : "printf 'LAST=%s\\n' \"$PWD\"");
  await b.wait(/LAST=.*right/i);
  await b.stop();
  console.log("INDEPENDENT_PANES", "ok");
  if (!windows) {
    await checkJob(false);
    await checkJob(true);
    await checkJob(true, true);
  }
} finally {
  for (const child of children) if (!child.stdin.destroyed) child.stdin.end();
  rmSync(root, { recursive: true, force: true });
}
