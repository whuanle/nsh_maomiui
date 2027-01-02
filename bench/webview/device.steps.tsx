import { test, open, expect } from "nsh/test";

// Only verify.mjs supplies a local port, grants trusted input and enables optional internet access.
const online = false;
const denied = false;
const base = "http://127.0.0.1:PORT";
if (denied) test("engine capability denied and retry remains available", async () => {
  const app = await open("./App.tsx", {width:1100,height:820});
  await app.waitFor("不可用");
  expect(app.shows("id:web-page-1")).toBe(false);
  await app.press("id:web-retry");
  await app.waitFor("不可用");
  await app.screenshot("unavailable.png");
});

if (!denied) test("isolated local page communicates in both directions", async () => {
  const app = await open("./App.tsx", { width: 1100, height: 820 });
  await app.waitFor("已载入");
  console.log("WEB local", app.texts("id:web-time"));
  await app.press("id:probe-note");
  await app.waitFor("text:/收到便签.*中文便签/");
  await app.screenshot("note.png");
  await app.press("id:probe-spoof");
  await app.waitFor("通过 spoof");
  await app.wait(150);
  expect(app.texts("id:web-note").join("").includes("中文便签")).toBe(true);
  await app.press("id:probe-timeout");
  await app.waitFor("通过 timeout");
  await app.press("id:web-send");
  await app.waitFor("text:/网页已确认/");
  console.log("WEB roundtrip", app.texts("id:web-note"));
  await app.screenshot("message.png");
  await app.onPick(() => [{name:"本地.html", type:"text/html", data:new TextEncoder().encode(
    '<title>Local</title><h1>离线文档</h1><script>document.body.textContent="Script ran"</script>')}]);
  await app.press("id:web-file");
  await app.waitFor("脚本已禁用");
  await app.waitFor("已载入");
  await app.screenshot("file.png");
  await app.press("id:web-close-2");
  await app.waitFor("text:/网页已确认/");
  for (let i = 3; i <= 8; i++) {
    await app.press("id:web-new");
    await app.waitFor("已载入");
    console.log("WEB cycle", i, app.texts("id:web-time"));
    await app.press("id:web-tab-1");
    await app.waitFor("text:/网页已确认/");
    await app.press("id:web-close-" + i);
    expect(app.shows("id:web-page-" + i)).toBe(false);
  }
}, 90000);

if (!denied) test("network errors, redirects and stop have recoverable states", async () => {
  const app = await open("./App.tsx", {width:1100,height:820});
  await app.waitFor("已载入");
  for (const [i, path] of ["deny","fail","delay"].entries()) {
    await app.paste("id:web-address", {text:base+"/"+path});
    await app.press("id:web-go");
    if (path === "delay") {
      await app.waitFor("停止");
      await app.press("id:web-refresh");
      await app.waitFor("已停止");
    }
    await app.waitFor("id:web-retry",{timeout:35000});
    console.log("WEB " + path, app.texts("id:web-error"));
    await app.screenshot(path+".png");
    if (path === "fail") {
      await app.press("id:web-retry");
      await app.waitFor("已载入");
      expect(app.value("id:web-address")).toBe(base+"/fail");
      console.log("WEB retry", app.texts("id:web-time"));
    }
    await app.press("id:web-close-" + (i === 0 ? 2 : i + 3));
    await app.waitFor("已载入");
  }
}, 120000);

if (online) test("search public docs, follow a result, navigate history, reload and switch tabs", async () => {
  const app = await open("./App.tsx", {width:1100,height:820});
  await app.waitFor("已载入");
  await app.press("id:web-docs");
  await app.waitFor("已载入",{timeout:35000});
  const address = () => app.value("id:web-address") ?? "";
  console.log("WEB docs", app.texts("id:web-time"));
  await app.screenshot("docs.png");
  await app.press("id:probe-search");
  await app.waitFor("通过 search",{timeout:20000});
  await app.waitUntil(() => address().includes("search.html") && app.shows("已载入"),{timeout:35000});
  await app.wait(1800);
  await app.screenshot("search.png");
  await app.press("id:probe-article");
  await app.waitFor("通过 article",{timeout:20000});
  await app.waitUntil(() => address().includes("library/pathlib.html") && app.shows("已载入"),{timeout:35000});
  console.log("WEB article", app.texts("id:web-time"));
  await app.screenshot("article.png");
  await app.press("id:web-back");
  await app.wait(1500);
  await app.screenshot("return.png");
  await app.waitUntil(() => address().includes("search.html") && app.shows("已载入"), {timeout:35000});
  console.log("WEB back", app.texts("id:web-time"));
  await app.press("id:web-forward");
  await app.waitUntil(() => address().includes("library/pathlib.html") && app.shows("已载入"), {timeout:35000});
  console.log("WEB forward", app.texts("id:web-time"));
  await app.press("id:web-refresh");
  await app.waitFor("已载入",{timeout:35000});
  console.log("WEB reload", app.texts("id:web-time"));
  await app.press("id:web-tab-1");
  await app.waitFor("本机通信");
  await app.press("id:web-tab-2");
  expect(address().includes("library/pathlib.html")).toBe(true);
  await app.press("id:web-external");
  await app.waitFor("使用系统浏览器打开？");
  await app.screenshot("confirmation.png");
  await app.press("id:web-cancel");
  expect(address().includes("library/pathlib.html")).toBe(true);
}, 240000);

if (!denied) test("named commands validate, multiplex and cancel in both directions", async () => {
  const app = await open("./BridgeTrial.tsx", { width: 1024, height: 480 });
  await app.waitUntil(() => app.enabled("id:exchange"));
  await app.press("id:exchange");
  await app.waitUntil(() => !app.shows("Waiting"));
  expect(app.texts("id:status")).toEqual(["rejected/timeout/true/true/ready/first/second/rejected/rejected/malformed/timeout"]);
});
