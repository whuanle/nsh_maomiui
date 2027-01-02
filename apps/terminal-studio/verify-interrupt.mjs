// Hold back the GUI's acknowledgement deliberately. Measure the actual PTY
// round trip without the native UI test runner's automatic settle waits.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { strict as assert } from "node:assert";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

export async function verifyInterrupt(env) {
  const exe = fileURLToPath(new URL("../../examples/terminal/pty/target/debug/maomi-pty", import.meta.url));
  const child = spawn(exe, ["96", "24", "--flow", "ssh", "maomi-test", "", "", ""], { env });
  const done = once(child, "close");
  const send = message => child.stdin.write(JSON.stringify(message) + "\n");
  const line = text => send({ data: text + "\r" });
  let output = "", hold = false, epoch = 0, frames = 0;
  let resumed = 0;
  const reader = createInterface({ input: child.stdout });
  reader.on("line", raw => {
    const [generation, data] = JSON.parse(raw);
    if (generation !== epoch) return;
    frames++;
    output = (output + data).slice(-4096);
    if (data.includes("INTERRUPTED=")) resumed = performance.now();
    if (data.includes("MAOMI_REMOTE_OUTPUT")) hold = true;
    if (!hold) send({ ack: epoch });
  });
  async function waitFor(pattern) {
    const until = performance.now() + 3000;
    while (!pattern.test(output)) {
      if (child.exitCode !== null || performance.now() >= until) throw Error("Missing " + pattern);
      await sleep(2);
    }
  }
  try {
    await waitFor(/passphrase/);
    line("demo");
    await waitFor(/REMOTE_READY/);
    line("pid");
    await waitFor(/SESSION_PID=\d+/);
    const id = output.match(/SESSION_PID=(\d+)/)[1];
    for (let i = 0; i < 3; i++) {
      line("flood");
      await waitFor(/MAOMI_REMOTE_OUTPUT/);
      const stoppedAt = frames;
      await sleep(150);
      assert.equal(frames, stoppedAt, "a blocked consumer must bound native process events");
      output = "";
      hold = false;
      resumed = 0;
      const start = performance.now();
      send({ interrupt: ++epoch });
      send({ ack: epoch - 1 }); // an obsolete acknowledgement racing the interrupt
      await waitFor(new RegExp("INTERRUPTED=" + id));
      const ms = Math.round(resumed - start);
      assert.ok(ms > 0 && ms < 1000, "slow SSH interrupt: " + ms + " ms");
      assert.ok(!output.includes("MAOMI_REMOTE_OUTPUT"), "old stream leaked into new generation");
      line("pid");
      await waitFor(new RegExp("SESSION_PID=" + id));
      console.log("SSH_BLOCKED_CONSUMER_OK", ms + " ms");
    }
  } finally {
    child.stdin.end();
    const stop = setTimeout(() => child.kill(), 1500);
    await done;
    clearTimeout(stop);
    reader.close();
  }
}
