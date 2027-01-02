// macOS integration fixture. The server listens only on loopback, requires
// this run's key and accepts a fixed set of test inputs, never shell code.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { verifyInterrupt } from "./verify-interrupt.mjs";

if (process.platform !== "darwin" || process.getuid() === 0) throw Error("Run as a regular user on macOS");
const here = fileURLToPath(new URL(".", import.meta.url));
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const { port } = probe.address();
await new Promise(resolve => probe.close(resolve));
const dir = mkdtempSync(join(tmpdir(), "maomi-ssh-"));
const user = userInfo().username;
const keygen = (...args) => execFileSync("/usr/bin/ssh-keygen", args, { encoding: "utf8" });
const put = (file, lines) => writeFileSync(join(dir, file), lines.join("\n") + "\n", { mode: 0o700 });
let server;
try {
  if (!/^[/\w.-]+$/.test(dir) || !/^[\w.-]+$/.test(user)) throw Error("Use a simple temporary directory and login name");
  keygen("-q", "-t", "ed25519", "-N", "", "-f", join(dir, "host"));
  keygen("-q", "-t", "ed25519", "-N", "demo", "-f", join(dir, "client"));
  const fingerprint = keygen("-lf", join(dir, "host.pub")).split(" ")[1];
  put("session", [
    "#!/bin/sh", "stty -echo", "printf 'REMOTE_READY\\n'",
    'while IFS= read -r line; do case "$line" in',
    "  size) printf 'REMOTE_GRID='; stty size ;;",
    "  pid) echo SESSION_PID=$$ ;;",
    "  flood) trap 'echo; echo INTERRUPTED=$$' INT",
    "    /usr/bin/yes MAOMI_REMOTE_OUTPUT | /usr/bin/head -c 134217728",
    "    trap - INT ;;",
    "  hello) printf '\\033[32m远端回显成功\\033[0m  \\033[38;5;208mINDEX\\033[0m  \\033[38;2;222;81;151mRGB\\033[0m\\n' ;;",
    "  quit) exit 9 ;;", "  *) echo UNEXPECTED ;;", "esac; done",
  ]);
  put("server.conf", [
    "ListenAddress 127.0.0.1", "Port " + port, "HostKey " + dir + "/host",
    "PidFile " + dir + "/pid", "AuthorizedKeysFile " + dir + "/client.pub",
    "AllowUsers " + user, "AuthenticationMethods publickey", "DisableForwarding yes",
    "PermitUserRC no", "PasswordAuthentication no", "KbdInteractiveAuthentication no",
    "PrintMotd no", "PrintLastLog no", "ForceCommand " + dir + "/session",
  ]);
  // PATH applies to the test subprocess tree only. Use the real OpenSSH
  // executable with isolated config, agent and known_hosts.
  put("client.conf", [
    "UserKnownHostsFile " + dir + "/known_hosts", "GlobalKnownHostsFile /dev/null",
    "IdentityAgent none", "IdentitiesOnly yes", "PasswordAuthentication no",
    "KbdInteractiveAuthentication no", "UpdateHostKeys no",
    "Host maomi-test maomi-retry.local maomi-stop.local", "  HostName 127.0.0.1", "  Port " + port, "  IdentityFile " + dir + "/client",
  ]);
  // Reproduce a denied first connect without resetting macOS privacy settings.
  // The subsequent SSH handshake still uses sshd on 127.0.0.1.
  put("ssh", [
    "#!/bin/sh", "for host do :; done",
    'case "$host" in maomi-retry.local|maomi-stop.local)',
    '  marker=' + dir + '/"$host"',
    '  echo attempt >> "$marker"',
    '  if [ "$(wc -l < "$marker")" -eq 1 ]; then',
    '    echo "ssh: connect to host $host port 22: No route to host" >&2',
    "    exit 255", "  fi ;;", "esac",
    "exec /usr/bin/ssh -F " + dir + '/client.conf "$@"',
  ]);
  server = spawn("/usr/sbin/sshd", ["-D", "-e", "-f", join(dir, "server.conf")], { stdio: ["ignore", "ignore", "pipe"] });
  await new Promise((resolve, reject) => {
    let log = "";
    server.on("error", reject);
    server.once("exit", () => reject(Error(log)));
    server.stderr.on("data", data => { log += data; if (log.includes("Server listening")) resolve(); });
  });
  const config = { user, port: String(port), identity: join(dir, "client"), fingerprint };
  const env = { ...process.env, PATH: dir + ":" + process.env.PATH };
  for (const suite of ["ssh.steps", "ssh-retry.steps", "ssh-interrupt.steps"]) {
    const steps = readFileSync(join(here, "shell", suite), "utf8");
    execFileSync(process.execPath, [join(here, "start.mjs"), "--test"], {
      env,
      input: steps.replace("__FIXTURE__", () => JSON.stringify(config)),
      stdio: ["pipe", "inherit", "inherit"], timeout: 90000,
    });
  }
  await verifyInterrupt(env);
  if (!readFileSync(join(dir, "known_hosts"), "utf8").trim()) throw Error("No host key stored by OpenSSH");
  for (const [host, count] of [["maomi-retry.local", 2], ["maomi-stop.local", 1]]) {
    if (readFileSync(join(dir, host), "utf8") !== "attempt\n".repeat(count)) throw Error("Unexpected launch count for " + host);
  }
} finally {
  if (server?.pid && server.exitCode === null && !server.signalCode) {
    server.kill();
    await once(server, "close");
  }
  rmSync(dir, { recursive: true, force: true });
}
