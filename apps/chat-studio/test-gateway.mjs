import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";

let calls = 0;
let remote = 0;
const server = createServer(async (req, res) => {
  if (req.method === "GET") {
    assert.equal(req.url, "/v1/models");
    assert.equal(req.headers.authorization, "Bearer session-token");
    remote++;
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ data: [{ id: "demo-chat-4b" }, { id: "demo-chat-8b" }] }));
  }
  assert.equal(req.url, "/v1/chat/completions");
  let data = "";
  for await (const chunk of req) data += chunk;
  const body = JSON.parse(data);
  assert.equal(body.stream, true);
  const last = body.messages.at(-1);
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const send = (delta, finish_reason = null) =>
    res.write("data: " + JSON.stringify({ choices: [{ delta, finish_reason }] }) + "\r\n\r\n");
  const answer = async text => {
    send({ content: text.slice(0, 2) });
    await pause(120);
    send({ content: text.slice(2) }, "stop");
  };
  if (body.model === "demo-chat-4b") {
    assert.equal(req.headers.authorization, "Bearer session-token");
    assert.equal(body.tools, undefined);
    remote++;
    if (remote < 4) {
      assert.equal(body.messages.length, 2);
      assert.equal(last.content, remote === 2 ? "请只回复 OK。" : "新模型你好");
      await answer(remote === 2 ? "OK。" : "来自第二个模型的流式回答");
    } else if (remote <= 6) {
      assert.equal(body.reasoning_effort, "medium");
      assert.equal(last.content.length, remote === 6 ? 3 : 2);
      const [png, jpeg] = last.content;
      for (const part of last.content) {
        assert.equal(part.type, "image_url");
        assert.equal(part.image_url.detail, "low");
      }
      assert.match(png.image_url.url, /^data:image\/png;base64,iVBOR/);
      assert.match(jpeg.image_url.url, /^data:image\/jpeg;base64,\/9j/);
      const bytes = Buffer.from(jpeg.image_url.url.split(",")[1], "base64");
      const frame = bytes.indexOf(Buffer.from([0xff, 0xc0]));
      assert.ok(frame > 0);
      assert.equal(bytes.readUInt16BE(frame + 7), 512);
      if (remote === 6) assert.match(last.content[2].image_url.url, /^data:image\/png;base64,iVBOR/);
      await answer(remote === 4 ? "已收到两张图片" : remote === 5 ? "重试图片完好" : "编辑后收到三张图片");
    } else {
      assert.equal(body.reasoning_effort, undefined);
      assert.equal(last.content, "请不要再次传图");
      assert.equal(data.includes("image_url"), false);
      assert.equal(data.includes("base64"), false);
      await answer("未再发送图片");
    }
    return res.end("data: [DONE]\n\n");
  }
  assert.equal(req.headers.authorization, "Bearer local-only");
  assert.equal(body.model, "test-chat");
  calls++;
  if (calls < 4) assert.equal(body.tools, undefined);
  if (calls === 1) {
    assert.match(last.content[1].text, /hour,requests,errors/);
    await answer("已接收请求样本");
  } else if (calls === 2) {
    assert.equal(body.messages.at(-2).content, "已接收请求样本");
    await answer("上下文完整");
  } else if (last.role === "tool") {
    const result = JSON.parse(last.content);
    assert.equal(result.trend, "7d");
    assert.equal(result.revision, 2);
    assert.equal(last.tool_call_id, "chart");
    await answer("已核对草稿");
  } else {
    if (calls > 3) assert(body.tools.some(t => t.function.name === "add_trend"));
    send({ tool_calls: [{ index: 0, id: "chart", function: { name: "add_trend", arguments: '{"window":' } }] });
    if (calls === 4) return res.end();
    await pause(80);
    send({ tool_calls: [{ index: 0, function: { arguments: '"7d"}' } }] }, "tool_calls");
  }
  res.end("data: [DONE]\n\n");
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  const child = spawn(process.execPath, [fileURLToPath(new URL("./start.mjs", import.meta.url)), "--gateway", "--local-test", "--verify"], {
    stdio: "inherit",
    env: { ...process.env, MAOMI_CHAT_API_KEY: "local-only", MAOMI_CHAT_MODEL: "test-chat",
      MAOMI_CHAT_ENDPOINT: "http://127.0.0.1:" + server.address().port + "/v1/chat/completions" },
  });
  const [code] = await once(child, "exit");
  assert.equal(code, 0);
  assert.equal(calls, 6);
  assert.equal(remote, 7);
} finally { server.close(); }
