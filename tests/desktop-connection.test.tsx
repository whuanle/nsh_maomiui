import { expect, open, test } from "nsh/test";
import { createDesktopConnection, type DesktopLink, type DesktopSample, type DesktopSource } from "maomi-ui-designs/desktop";
import { httpDesktopSource } from "../cases/desktop-sources";

const wait = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms));
const start = () => open("../cases/desktop-studio-case.tsx", { width: 1070, height: 920 });
function deferred<T>() {
  let resolve!: (value: T) => void;
  const wait = new Promise<T>(finish => { resolve = finish; });
  return { wait, resolve };
}
const source = (open: DesktopSource["open"]): DesktopSource => ({ name: "test", kind: "simulation", open });

test("opening and reads time out even when the transport ignores abort and returns late", async () => {
  const pending = deferred<DesktopLink>();
  const reading = deferred<DesktopSample>();
  let closed = 0;
  const link = { async read() { return reading.wait; }, async send() {}, close() { closed++; } };
  const channel = createDesktopConnection(source(() => pending.wait), { timeoutMs: 35 });
  try {
    const connect = channel.connect();
    expect(await channel.connect()).toBe(false);
    expect(await connect).toBe(false);
    expect(channel.phase()).toBe("lost");
    pending.resolve(link);
    await wait();
    expect(closed).toBe(1);
    expect(await channel.connect()).toBe(true);
    await wait(75);
    expect(channel.phase()).toBe("lost");
    reading.resolve({ latencyMs: 12 });
    await wait();
    expect(channel.sample()).toBe(null);
    expect(closed).toBe(2);
  } finally { channel.dispose(); }
  expect(await channel.connect()).toBe(false);
});

test("reconnect keeps a failed message id, ignores a late ACK and deduplicates incoming samples", async () => {
  const old = deferred<string>();
  const ids: string[] = [];
  let latencyMs = NaN;
  let sending!: AbortSignal;
  const channel = createDesktopConnection(source(async () => ({
    async read() { return { latencyMs, incoming: { id: "greeting", text: "你好" } }; },
    async send({ id }, signal) {
      ids.push(id);
      if (ids.length === 1) { sending = signal; return await old.wait; }
      return "new";
    },
  })), { alertMs: 50, intervalMs: 5000 });
  try {
    expect(channel.send("offline")).toBe(false);
    await channel.connect();
    await wait();
    expect(channel.quality()).toBe("unknown");
    latencyMs = 50;
    await channel.refresh();
    expect(channel.quality()).toBe("alert");
    expect(channel.receivedCount()).toBe(1);
    expect(channel.send("   ")).toBe(false);
    expect(channel.send("test")).toBe(true);
    const id = ids[0];
    channel.dismiss(id);
    expect(channel.messages().length).toBe(2);
    channel.disconnect();
    expect(sending.aborted).toBe(true);
    expect(channel.sentCount()).toBe(0);
    expect(channel.messages()[1].status).toBe("failed");
    latencyMs = 0;
    await channel.connect();
    expect(channel.retry(id)).toBe(true);
    expect(channel.retry(id)).toBe(false);
    await wait();
    old.resolve("stale");
    await wait();
    expect(ids).toEqual([id, id]);
    expect(channel.sentCount()).toBe(1);
    expect(channel.receivedCount()).toBe(2);
    expect(channel.messages().map(item => item.text)).toEqual(["你好", "test", "new"]);
    expect(channel.messages()[1].status).toBe("sent");
    expect(channel.quality()).toBe("normal");
  } finally { channel.dispose(); }
});

test("conversation counts survive eviction without counting a repeated poll or dismissing a row twice", async () => {
  let index = 0;
  const channel = createDesktopConnection(source(async () => ({
    async read() { return { latencyMs: 2, incoming: { id: String(index), text: "sample" } }; },
    async send() {},
  })), { intervalMs: 60000 });
  try {
    await channel.connect();
    await wait();
    for (index = 1; index <= 26; index++) {
      await channel.refresh();
      await channel.refresh();
    }
    expect(channel.messages().length).toBe(24);
    expect(channel.receivedCount()).toBe(27);
    const id = channel.messages()[0].id;
    channel.dismiss(id);
    channel.dismiss(id);
    expect(channel.messages().length).toBe(23);
    expect(channel.receivedCount()).toBe(27);
    expect(channel.sentCount()).toBe(0);
  } finally { channel.dispose(); }
});

test("failed deliveries stay retriable within a bounded history and untrusted HTTP origins fail closed", async () => {
  const channel = createDesktopConnection(source(async () => ({
    async read() { return null; },
    async send() { throw Error("failed"); },
  })));
  try {
    await channel.connect();
    for (let i = 0; i < 24; i++) expect(channel.send("note-" + i)).toBe(true);
    await wait();
    expect(channel.messages()[0].status).toBe("failed");
    expect(channel.send("overflow")).toBe(false);
    channel.dismiss(channel.messages()[0].id);
    expect(channel.send("allowed")).toBe(true);
    expect(channel.messages().length).toBe(24);
  } finally { channel.dispose(); }
  for (const base of ["http://example.org", "https://example.org/path", "https://name@example.org", "file:///"]) {
    expect(() => httpDesktopSource(base)).toThrow("origin");
  }
});

test("simulation expires, recovers, retries and switches to local verification without leaking the draft", async () => {
  const app = await start();
  await app.press("id:desktop-tab-3");
  await app.press("id:link-0-connect");
  await app.waitFor("在线  ·  正常");
  await app.press("id:source-typing");
  await app.waitFor("对方正在输入…");
  await app.press("id:source-alert");
  await app.waitFor("在线  ·  延迟告警");
  await app.press("id:source-stall");
  await app.waitFor("在线  ·  数据过期", { timeout: 5000 });
  await app.press("id:source-alert");
  await app.press("id:source-stall");
  await app.waitFor("在线  ·  正常");
  await app.press("id:source-fail");
  await app.type("id:link-0-draft", "probe");
  await app.press("id:link-0-send");
  await app.waitFor("发送失败");
  await app.waitFor("待重试 1");
  await app.waitFor("已送达 0");
  await app.press("id:source-fail");
  await app.press("id:link-0-retry-0");
  await app.waitFor("工位回执 · probe");
  await app.waitFor("已送达 1");
  expect(app.shows("待重试 1")).toBe(false);
  await app.press("id:source-offline");
  await app.waitFor("连接中断  ·  无实时数据");
  await app.press("id:source-offline");
  await app.press("id:link-0-connect");
  await app.waitFor("在线  ·  正常");
  await app.type("id:link-0-draft", "模拟草稿");
  await app.press("id:source-1");
  expect(app.value("id:link-1-draft")).toBe("");
  await app.press("id:link-1-connect");
  await app.waitFor("text:/系统网络/");
  await app.type("id:link-1-draft", "test");
  await app.press("id:link-1-send");
  await app.waitFor("本机已校验 · test");
  await app.press("id:source-0");
  expect(app.value("id:link-0-draft")).toBe("模拟草稿");
  await app.waitFor("在线  ·  正常");
}, 45000);
