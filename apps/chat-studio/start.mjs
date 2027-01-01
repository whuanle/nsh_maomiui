// Generate a consumer at the same depth as apps/chat-studio. Never write API keys to the staged app.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gatewayAddress } from "./endpoint.ts";
import { generation } from "./generation.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const output = join(here, "../../output");
const device = process.argv.includes("--device");
const gateway = process.argv.includes("--gateway");
const preset = process.argv.includes("--preset");
const effort = process.argv.includes("--quick") ? "none" : (process.env.MAOMI_CHAT_EFFORT || "default");
const vision = process.env.MAOMI_CHAT_VISION || "off";
const options = generation({ effort, vision });
if (effort !== options.effort || vision !== options.vision) throw Error("Invalid MAOMI_CHAT_EFFORT or MAOMI_CHAT_VISION.");
const live = process.argv.includes("--live");
const visual = process.argv.includes("--vision-test");
if (visual && (!live || vision === "off")) throw Error("--vision-test requires --live and an enabled MAOMI_CHAT_VISION.");
const verify = process.argv.includes("--verify");
const pack = process.argv.includes("--package");
if (device && process.platform !== "darwin") throw Error("--device requires macOS and Apple Intelligence");
if (pack && gateway) throw Error("Run --gateway from the terminal to provide the current process environment.");
if (preset && gateway) throw Error("Use either --preset for an editable first-run connection or --gateway for process credentials.");
if (live && (!preset || !verify)) throw Error("--live requires --preset --verify and sends real test prompts.");
if (verify && gateway && !process.argv.includes("--local-test")) throw Error("Gateway tests require the local test server.");
mkdirSync(output, { recursive: true });
const dir = mkdtempSync(join(output, ".maomi-chat-"));
console.log(dir);
function run(cmd, ...args) {
  const test = args[0] === "test";
  const result = spawnSync(cmd, args, { cwd: dir, encoding: "utf8", stdio: test ? "pipe" : "inherit", maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (test) {
    const log = result.stdout + result.stderr;
    writeFileSync(join(dir, "trial.log"), log);
    console.log(log.split("\n").filter(s => /TRIAL|✗|✓/.test(s)).join("\n"));
    if (result.status) console.error(log.slice(-2400));
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
for (const file of readdirSync(here)) {
  if (/\.(tsx?|svg|json)$/.test(file) && file !== "nsh.json") copyFileSync(join(here, file), join(dir, file));
}
const manifest = JSON.parse(readFileSync(join(here, "nsh.json"), "utf8"));
const imports = ['import type { Preset, Service } from "./services";'];
const services = [];
if (preset) {
  const { address } = gatewayAddress(process.env.MAOMI_CHAT_ENDPOINT || "");
  const model = process.env.MAOMI_CHAT_MODEL?.trim();
  if (!model) throw Error("Set MAOMI_CHAT_MODEL to the model ID.");
  const name = process.env.MAOMI_CHAT_LABEL?.trim() || model;
  imports.push("export const preset: Preset = " + JSON.stringify({ address, name, model, ...options }) + ";");
} else imports.push("export const preset: Preset | undefined = undefined;");
if (device) {
  const bridge = join(dir, "MaomiFoundation");
  const speech = join(dir, "MaomiDictation");
  run("swiftc", "-parse-as-library", join(here, "../../examples/ai-assistant/FoundationBridge.swift"), "-o", bridge);
  run("swiftc", join(here, "Dictation.swift"), "-o", speech);
  if (pack) imports.push('import bridge from "./MaomiFoundation?url";',
    'import speech from "./MaomiDictation?url";', 'export const dictationPath = speech;');
  else {
    manifest.capabilities.process = { execute: [bridge, speech] };
    imports.push("const bridge = " + JSON.stringify(bridge) + ";");
    imports.push("export const dictationPath = " + JSON.stringify(speech) + ";");
  }
  services.push('{ kind: "apple", label: "Apple 本机", path: bridge }');
} else imports.push("export const dictationPath: string | undefined = undefined;");
if (gateway) {
  const address = process.env.MAOMI_CHAT_ENDPOINT || "";
  gatewayAddress(address);
  const endpoint = new URL(address);
  if (verify && endpoint.hostname !== "127.0.0.1") throw Error("Tests are restricted to the loopback server.");
  const model = process.env.MAOMI_CHAT_MODEL?.trim();
  if (!model) throw Error("Set MAOMI_CHAT_MODEL to the gateway model ID.");
  manifest.capabilities.process = { ...manifest.capabilities.process, env: ["MAOMI_CHAT_API_KEY"] };
  imports.push('import host from "process";');
  services.push('{ kind: "gateway", label: "兼容网关", endpoint: ' + JSON.stringify(endpoint.href) +
    ', model: ' + JSON.stringify(model) + ', generation: ' + JSON.stringify(options) + ', key: host.env.MAOMI_CHAT_API_KEY }');
}
writeFileSync(join(dir, "nsh.json"), JSON.stringify(manifest, null, 2));
writeFileSync(join(dir, "connections.ts"), imports.join("\n") + "\nexport const services: Service[] = [" + services.join(", ") + "];\n");
run("nsh", "check");
if (verify) {
  const name = visual ? "vision" : live ? "live" : gateway ? "gateway" : device ? "device" : "screens";
  const script = join(dir, ".tests", name + ".test.tsx");
  mkdirSync(join(dir, ".tests"));
  const steps = readFileSync(join(here, ".tests", name + ".steps.tsx"), "utf8");
  writeFileSync(script, gateway ? steps.replace("LOCAL_TEST_ORIGIN", new URL(process.env.MAOMI_CHAT_ENDPOINT).origin) : steps);
  process.on("exit", () => rmSync(script, { force: true }));
  run("nsh", "test", "--target", process.platform === "darwin" ? "macos" : process.platform === "win32" ? "windows" : "linux",
    "--headless", "--verbose", ...(process.argv.includes("--fps") ? ["--fps"] : []), script);
} else if (pack) {
  const destination = join(output, preset && vision !== "off" ? "chat-studio-" + manifest.version : preset ? "chat-studio-remote" : "chat-studio");
  run("nsh", "package", "--target", "macos", "--sign", "-", "-o", destination);
  const app = join(destination, manifest.name + ".app");
  // NSH 0.11.1 does not generate a local network usage description from network.http.
  run("plutil", "-replace", "NSLocalNetworkUsageDescription", "-string",
    "连接你指定的局域网 AI 服务，获取可用模型并发送对话、所选附件和工具结果。", join(app, "Contents/Info.plist"));
  if (device) {
    run("plutil", "-replace", "NSMicrophoneUsageDescription", "-string",
      "仅在你启动听写时使用麦克风，语音在本机识别。", join(app, "Contents/Info.plist"));
    run("plutil", "-replace", "NSSpeechRecognitionUsageDescription", "-string",
      "将中文语音在本机转成可编辑的草稿，由你确认后发送。", join(app, "Contents/Info.plist"));
  }
  run("codesign", "--force", "--sign", "-", app);
  run("codesign", "--verify", "--deep", "--strict", app);
} else run("nsh", "run");
