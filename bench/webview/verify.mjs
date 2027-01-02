// Run in isolation. Only --online accesses public docs, only this disposable harness receives trusted input.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const here = join(repo, "bench/webview");
const denied = process.argv.includes("--denied");
const online = !denied && process.argv.includes("--online");
const monitor = process.argv.includes("--fps");
if (process.platform !== "darwin") throw Error("The native trial runs on macOS.");
let failed = false;
const server = createServer((req, res) => {
  if (req.url === "/delay") return; // The test presses Stop and then closes the tab.
  if (req.url === "/fail" && !failed) {
    failed = true;
    res.writeHead(200, { "Content-Type": "text/html", "Content-Length": "2048" });
    res.flushHeaders();
    return setTimeout(() => res.destroy(), 60);
  }
  if (req.url === "/deny") {
    res.writeHead(302, { Location: "https://outside.invalid/no-navigation" });
    return res.end();
  }
  res.setHeader("Content-Type", "text/html;charset=utf-8");
  res.end("<title>Local test</title><h1>Local test</h1>");
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
mkdirSync(join(repo, "output"), { recursive: true });
const dir = mkdtempSync(join(repo, "output/.webview-"));
console.log(dir);
const testFile = join(dir, "device.test.tsx");
try {
  const root = JSON.parse(readFileSync(join(repo, "nsh.json")));
  const dependencies = {};
  for (const name of ["maomi-ui","maomi-ui-webview"]) {
    dependencies[name] = { ...root.dependencies[name], path: "../../" + root.dependencies[name].path };
  }
  const hosts = ["127.0.0.1"];
  if (online) hosts.push("docs.python.org");
  writeFileSync(join(dir, "nsh.json"), JSON.stringify({
    name: "WebView trial", id: "cn.whuanle.maomi.web.trial", version: "1.0.0", build: 1,
    theme: "../../theme.json", entry: "App.tsx", dependencies,
    capabilities: denied ? { windows: true } : { windows: true, picker: true, webview: { hosts, input: true } },
  }));
  writeFileSync(join(dir, "tsconfig.json"),JSON.stringify({ extends: "./.nsh/tsconfig.json", include: ["*.ts","*.tsx"] }));
  for (const file of ["webview-studio.tsx","webview-studio.css.ts","webview-document.ts"]) copyFileSync(join(repo, "cases", file), join(dir, file));
  // The NSH monitor intercepts pointer events at the top right. Reserve room above the real toolbar.
  copyFileSync(join(here, "BridgeTrial.tsx"), join(dir, "BridgeTrial.tsx"));
  const trial = readFileSync(join(here, "Trial.tsx"),"utf8").replace("../../cases/", "./");
  writeFileSync(join(dir, "App.tsx"), monitor ? trial.replace('class="flex-1 bg-card"', 'class="flex-1 bg-card" style={{ paddingTop: 200 }}') : trial);
  writeFileSync(testFile,readFileSync(join(here, "device.steps.tsx"),"utf8")
    .replace("const online = false", "const online = " + online)
    .replace("const denied = false", "const denied = " + denied)
    .replace("http://127.0.0.1:PORT", "http://127.0.0.1:" + server.address().port));
  async function run(...args) {
    const child = spawn("nsh",args,{cwd:dir});
    let log = "";
    const collect = chunk => {
      appendFileSync(join(dir, args[0] + ".log"),chunk);
      log += chunk;
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    const code = await new Promise((resolve,reject) => {
      child.on("error",reject);
      child.on("close",resolve);
    });
    for (const line of log.split("\n")) if (/WEB |PROBE|✓|✗/.test(line)) console.log(line.slice(0,360));
    if (code !== 0) throw Error(log.slice(-2200));
  }
  await run("check");
  await run("test","--target","macos","--headless","--verbose",...(monitor ? ["--fps"] : []),...(online && process.argv.includes("--docs-only") ? ["--filter","search public"] : []),"device.test.tsx");
} finally {
  rmSync(testFile,{force:true});
  server.closeAllConnections();
  server.close();
}
