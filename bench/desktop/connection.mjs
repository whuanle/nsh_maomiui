// A disposable desktop app, read-only fixtures and a real service on a random loopback port.
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const workspace = JSON.parse(readFileSync(join(root, "nsh.json")));
const target = process.platform === "darwin" ? "macos" : process.platform === "win32" ? "windows" : "linux";
mkdirSync(join(root, "output"), { recursive: true });
const dir = mkdtempSync(join(root, "output/desktop-"));
const data = join(dir, "fixtures");
mkdirSync(data);
console.log(dir);
const dependencies = {};
for (const name of ["maomi-ui", "maomi-ui-designs"]) {
  const dep = workspace.dependencies[name];
  dependencies[name] = { ...dep, path: "../../" + dep.path };
}
writeFileSync(join(dir, "nsh.json"), JSON.stringify({
  id: "org.maomi.desktop.trial", name: "Desktop trial", entry: "App.tsx", version: "1.0.0", build: 1,
  theme: "theme.json", dependencies,
  capabilities: { windows: true, picker: true, fs: { read: [data] }, network: { hosts: ["127.0.0.1"] } },
}));
writeFileSync(join(dir, "tsconfig.json"), JSON.stringify({ extends: "./.nsh/tsconfig.json", include: ["*.ts","*.tsx"] }));
copyFileSync(join(root, "theme.json"), join(dir, "theme.json"));
for (const file of ["desktop-studio.tsx", "desktop-motion.tsx", "desktop-workspace.tsx", "desktop-sources.ts", "desktop-tools.tsx"]) {
  copyFileSync(join(root, "cases", file), join(dir, file));
}
const fixtures = {
  "空.txt": Buffer.alloc(0),
  "样本 01.csv": Buffer.from("A,B,C\n1,2,3\n".repeat(2240)),
  "large.bin": Buffer.alloc(1024 * 1024 + 1),
  "telemetry.bin": Buffer.alloc(180224, 72),
};
const uris = Object.entries(fixtures).map(([name, bytes]) => {
  const path = join(data, name);
  writeFileSync(path, bytes);
  return pathToFileURL(path).href;
});
const messages = [];
let polls = 0;
const versions = [];
let remote = { text: "", revision: 1 };
const server = createServer((request, response) => {
  response.setHeader("Content-Type", "application/json;charset=utf-8");
  if (request.url === "/notes/Brief" || request.url === "/notes/Notes") {
    const respond = () => {
      response.setHeader("ETag", '"' + remote.revision + '"');
      response.end(JSON.stringify({ text: remote.text }));
    };
    if (request.method === "GET") return respond();
    if (request.method === "PUT" && request.url === "/notes/Brief") {
      let body = "";
      request.setEncoding("utf8");
      request.on("data", part => { body += part; });
      request.on("end", () => {
        versions.push(request.headers["if-match"]);
        // Two concurrent writers. Even an explicit overwrite may encounter a newer revision.
        if (versions.length <= 2) remote = { text: "另一端稿件 " + versions.length, revision: remote.revision + 1 };
        if (request.headers["if-match"] !== '"' + remote.revision + '"') response.statusCode = 412;
        else remote = { text: JSON.parse(body).text, revision: remote.revision + 1 };
        respond();
      });
      return;
    }
  }
  if (request.url === "/status" && request.method === "GET") {
    polls++;
    return response.end(JSON.stringify({ id: "v1", text: "本地服务在线", typing: true }));
  }
  if (request.url === "/messages" && request.method === "POST") {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", part => { body += part; });
    request.on("end", () => {
      const message = JSON.parse(body);
      messages.push(message);
      // Return a mismatched ACK on the first attempt. The UI must require an explicit retry.
      response.end(JSON.stringify(messages.length === 1 ? { id: "unrelated" }
        : { id: message.id, reply: "服务回执 · " + message.text }));
    });
    return;
  }
  response.writeHead(404);
  response.end("{}");
});
async function run(args, input = "") {
  const child = spawn("nsh", args, { cwd: dir, timeout: 90000 });
  let log = "";
  const collect = data => { log += data; };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);
  const done = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
  });
  child.stdin.end(input);
  const code = await done;
  writeFileSync(join(dir, args.at(-1) === "Cloud.tsx" ? "cloud.log" : args[0] + ".log"), log);
  console.log(log.split("\n").filter(line => /✓|TRIAL/.test(line)).join("\n"));
  assert.equal(code, 0, log.slice(-3000));
}

await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
try {
  writeFileSync(join(dir, "App.tsx"), `
    import { mount, Scroll, signal, Storage, Text, token } from "nsh";
    import { Window } from "maomi-ui/platform";
    import { Button } from "maomi-ui";
    import { DesktopStudio } from "./desktop-studio";
    import { httpDesktopSource } from "./desktop-sources";
    const source = httpDesktopSource("http://127.0.0.1:${server.address().port}");
    let guard: (() => Promise<boolean>) | undefined;
    const result = signal("pending");
    mount(() => <Window id="main" defaultSize={{width:1050,height:890}}>
      <Scroll style={{flex:1, backgroundColor:token("background")}} contentStyle={{padding:16, gap:12}}>
        <DesktopStudio service={source} onGuard={next => { guard = next; }} />
        <Button testID="external" label="模拟另一窗口写入测试便笺"
          onPress={() => void Storage.setItem("maomi.desktop.notes.Brief","另一个窗口")} />
        <Button testID="guard" label="测试退出检查" onPress={async () => {
          result.set("waiting");
          result.set(await guard?.() ? "allowed" : "prevented");
        }} />
        <Text>{result()}</Text>
      </Scroll>
    </Window>);
  `);
  await run(["check", "--offline"]);
  await run(["test", "--offline", "--headless", "--target", target, "App.tsx"], `
    await app.dropFiles("id:transfer-picker-drop", ${JSON.stringify(uris)});
    await app.waitFor("已完成 2 / 2", { timeout: 10000 });
    await app.waitFor("text:/已跳过 2 项/");
    await app.press("id:transfer-1-down");
    if (app.enabled("id:transfer-2-up")) throw Error("Expected second item to be first");
    await app.screenshot("desktop-files.png");
    await app.drag("id:transfer-1-handle", "id:transfer-bin");
    await app.waitFor("已完成 1 / 1");
    await app.press("id:transfer-undo");
    await app.waitFor("已完成 2 / 2");
    await app.press("id:desktop-tab-3");
    await app.press("id:source-2");
    await app.press("id:link-2-connect");
    await app.waitFor("本地服务在线");
    await app.type("id:link-2-draft", "检查站点 01");
    await app.press("id:link-2-send");
    await app.waitFor("发送失败");
    await app.screenshot("desktop-mismatch.png");
    await app.press("id:link-2-retry-0");
    await app.waitFor("服务回执 · 检查站点 01");
    await app.waitFor("已送达");
    await app.screenshot("desktop-service.png");
    console.log("TRIAL", app.texts("id:link-2-state"), app.texts("id:link-2-detail"));
    await app.press("id:desktop-tab-1");
    await app.press("id:external");
    await app.type("id:desktop-draft-0", "本机草稿");
    await app.waitFor("其他窗口已更改此便笺。");
    await app.screenshot("desktop-conflict.png");
    await app.press("id:desktop-load-other");
    if (app.value("id:desktop-draft-0") !== "另一个窗口") throw Error("Missing external text");
    await app.press("id:desktop-offline");
    await app.type("id:desktop-draft-0", "编辑");
    await app.press("id:desktop-close");
    app.onDialog(() => "取消");
    await app.press("id:guard");
    await app.waitFor("prevented");
    app.onDialog(() => "保存全部");
    await app.press("id:guard");
    await app.waitFor("id:desktop-note-0");
    await app.waitFor("重试");
    await app.press("id:desktop-offline");
    await app.waitFor("已保存");
    await app.press("id:guard");
    await app.waitFor("allowed");
    console.log("TRIAL closed notes survived cancel and failed save, then saved on reconnect");
  `);
  const cloud = readFileSync(join(dir, "App.tsx"), "utf8")
    .replaceAll("httpDesktopSource", "httpDesktopNotebook").replace("service={source}", "notebook={source}");
  writeFileSync(join(dir, "Cloud.tsx"), cloud);
  await run(["test", "--offline", "--headless", "--target", target, "Cloud.tsx"], `
    await app.press("id:desktop-tab-1");
    await app.waitFor("text:/服务便笺/");
    await app.type("id:desktop-draft-0", "同步测试草稿");
    await app.waitFor("服务端已有新版本。");
    await app.press("id:desktop-overwrite");
    await app.waitFor("另一端稿件 2");
    await app.screenshot("desktop-cloud.png");
    await app.press("id:desktop-overwrite");
    await app.waitFor("已保存");
    if (app.value("id:desktop-draft-0") !== "同步测试草稿") throw Error("Lost the local draft");
  `);
  assert.deepEqual(versions, ['"1"', '"2"', '"3"']);
  assert.equal(remote.text, "同步测试草稿");
  console.log("TRIAL PUT If-Match", versions, "two conflicts then saved");
  for (const [name, bytes] of Object.entries(fixtures)) assert.deepEqual(readFileSync(join(data, name)), bytes);
  assert.ok(polls > 0);
  assert.equal(messages.length, 2);
  assert.ok(messages[0].id);
  assert.equal(messages[0].text, "检查站点 01");
  assert.deepEqual(messages[1], messages[0]);
  console.log("TRIAL", { polls, attempts: messages.length, sameClientId: true, unchangedFiles: 4 });
} finally {
  server.closeAllConnections();
  server.close();
}
