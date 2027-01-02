// Standalone local test build. Keep the opt-in PTY helper out of the log viewer.
import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

if (process.platform !== "darwin") throw Error("The macOS bundle requires macOS and its signing tools");
const root = fileURLToPath(new URL("../../", import.meta.url));
const run = (program, ...args) => execFileSync(program, args, { cwd: root, stdio: "inherit" });
const pty = join(root, "examples/terminal/pty");
const target = join(pty, "target");
run("cargo", "build", "--release", "--locked", "--manifest-path", join(pty, "Cargo.toml"), "--target-dir", target);
mkdirSync(join(root, "output"), { recursive: true });
const out = mkdtempSync(join(root, "output/terminal-macos-"));
const name = "Maomi Terminal Shell";
run("nsh", "package", "--target", "macos", "--name", name, "-o", out, "apps/terminal-studio/shell");
const app = join(out, name + ".app");
const resources = join(app, "Contents/Resources/nsh");
// macOS attributes OpenSSH's local network request to its parent app.
run("plutil", "-replace", "NSLocalNetworkUsageDescription", "-string",
  "用于通过 SSH 连接你指定的局域网主机，以及运行需要访问本地网络的终端命令。",
  join(app, "Contents/Info.plist"));
// NSH resolves packaged programs relative to the installed assets. Drop the
// development PATH grant and launcher marker before signing this local build.
const permissions = join(resources, "capabilities.json");
const capabilities = JSON.parse(readFileSync(permissions, "utf8"));
capabilities.process = { env: ["SSH_AUTH_SOCK"] };
writeFileSync(permissions, JSON.stringify(capabilities));
const assets = join(resources, "assets");
const helper = join(assets, "maomi-pty");
mkdirSync(assets, { recursive: true });
copyFileSync(join(target, "release/maomi-pty"), helper);
chmodSync(helper, 0o755);
for (const path of [helper, app]) run("codesign", "--force", "--sign", "-", path);
run("codesign", "--verify", "--deep", "--strict", app);
console.log(app);
