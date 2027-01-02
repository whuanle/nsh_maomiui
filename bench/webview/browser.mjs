// Exercise the packaged app's public UI, without input injection or any external server.
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

const target = process.argv[2] ?? "macos";
assert(["macos", "windows", "linux"].includes(target));
const counts = new Map();
const server = createServer((req, res) => {
  const path = req.url;
  counts.set(path, (counts.get(path) ?? 0) + 1);
  if (path === "/slow" && counts.get(path) === 1) return;
  if (path === "/jump") {
    res.writeHead(302, { Location: other });
    return res.end();
  }
  res.setHeader("Content-Type", "text/html;charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  const title = path.startsWith("/tab-") ? "Document " + path.slice(5) :
    path === "/first" ? "Original page" : path === "/other" ? "Cross-site destination" : "Retried page";
  res.end("<title>" + title + "</title><h1>" + title + "</h1>");
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
const other = "http://localhost:" + server.address().port + "/other";
const steps = `
await app.setViewport(1180,820)
const address = () => app.value("id:web-address")
const visit = async url => {
  await app.keyboard.press("mod+l")
  await app.keyboard.press("mod+a")
  await app.paste("id:web-address", {text:url})
  await app.press("id:web-go")
}
const arrived = async (url,title) => {
  await app.waitUntil(() => address() === url && !app.shows("id:web-loading") && app.shows(title), {timeout:10000})
  if(app.shows("id:web-error")) throw Error("cannot navigate to " + url)
}
await app.waitFor("id:browser-search")
await app.paste("id:browser-search", {text:"${origin}/first"})
await app.submit("id:browser-search")
await arrived("${origin}/first","Original page")
await visit("${origin}/jump")
await arrived("${other}","Cross-site destination")
if(app.shows("id:web-tab-2")) throw Error("redirect created a second tab")
await app.press("id:web-back")
await arrived("${origin}/first","Original page")
await app.press("id:web-forward")
await arrived("${other}","Cross-site destination")
await app.press("id:browser-home")
await app.waitFor("id:browser-search")
await app.press("id:web-back")
await arrived("${other}","Cross-site destination")
await app.press("id:browser-history")
await app.waitFor("id:browser-visit-1")
if (app.shows("id:browser-visit-2")) throw Error("duplicated or provisional history")
await app.press("id:browser-dismiss")
await app.press("id:web-new")
await app.press("id:browser-vertical")
await app.press("id:web-tab-1")
await arrived("${other}","Cross-site destination")
await app.press("id:web-close-1")
await app.press("id:browser-history")
await app.press("id:browser-reopen")
await arrived("${other}","Cross-site destination")
await app.press("id:browser-history")
await app.press("id:browser-clear")
await app.waitFor("本次会话还没有访问过网页")
await app.press("id:browser-dismiss")
await app.press("id:browser-vertical")
await visit("${origin}/slow")
await app.waitFor("id:web-loading")
await app.press("id:web-refresh")
await app.waitFor("已停止")
await app.press("id:web-retry")
await arrived("${origin}/slow","Retried page")
await app.press("id:browser-more")
await app.press("id:web-script")
await app.waitFor("脚本已禁用")
await app.waitFor("已载入")
await app.press("id:web-refresh")
await app.waitFor("已载入")
// Keep more than six distinct, loaded WebViews alive and verify the first and last after overflow.
for (let i = 1; i <= 10; i++) {
  await app.press("id:web-new")
  const url = "${origin}/tab-" + i
  await app.paste("id:browser-search", {text:url})
  await app.submit("id:browser-search")
  await arrived(url, "Document " + i)
}
await app.waitFor("id:web-scroll-prev")
await app.setViewport(640,540)
await app.waitUntil(() => !app.layout("id:web-close-13").clipped)
await app.keyboard.press("ctrl+tab")
await app.waitUntil(() => !app.layout("id:web-tab-2").clipped)
await app.press("id:web-tab-4")
await arrived("${origin}/tab-1", "Document 1")
await app.press("id:browser-vertical")
await app.press("id:web-tab-13")
await arrived("${origin}/tab-10", "Document 10")

`;
try {
  const proc = spawn("nsh", ["test", "--target", target, "--headless", "App.tsx"], {
    cwd: fileURLToPath(new URL("../../apps/webview-studio/", import.meta.url)), stdio: ["pipe","inherit","inherit"],
  });
  proc.stdin.end(steps);
  const code = await new Promise((resolve, reject) => {
    proc.on("error", reject);
    proc.on("close", resolve);
  });
  assert.equal(code, 0, "browser interaction failed");
  assert(counts.get("/other") >= 2 && counts.get("/slow") >= 3, "expected real requests on reopen and retry");
  for (let i = 1; i <= 10; i++) assert.equal(counts.get("/tab-" + i), 1, "tab reloaded on selection");
  console.log("Navigation, history, reopening, stop/retry, scripts and 10 retained WebViews passed.");
} finally {
  server.closeAllConnections();
  server.close();
}
