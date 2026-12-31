import { test } from "node:test";
import assert from "node:assert/strict";
import { createAgentRuntime, objectSchema, memoryStore, createHistory } from "../../src/extensions/chat/ai/index.ts";
import {
  moai,
  moaiBi,
  measureProfile,
  agUi,
  claude,
  openaiChat,
  openaiResponses,
  gemini,
  parseSse,
  applyStatePatch,
} from "../../src/extensions/chat/ai/protocols.ts";
import { createServer } from "node:http";

const fields = objectSchema({ expectedRevision: { type: "integer", minimum: 0 } });
const empty = objectSchema();
const identity = { surface: "ops-dashboard-design", scope: "account/workspace", resource: "dashboard" };
function setup(options = {}, overrides = {}) {
  let version = 1;
  const engine = createAgentRuntime(options);
  const binding = engine.bindSurface({
    ...identity,
    revision: () => version,
    readContext: () => ({ version, title: "趋势" }),
    evidence: (r) => r.call.name === "fe_validate_design" && r.result.revision === version,
    tools: [
      {
        name: "fe_apply_design",
        effect: "draft",
        description: "apply",
        parameters: fields,
        execute: () => ({ ok: true, revision: ++version }),
      },
      {
        name: "fe_validate_design",
        effect: "read",
        description: "check",
        parameters: empty,
        execute: () => ({ ok: true, revision: version, readyForCompletion: true }),
      },
    ],
    ...overrides,
  });
  return { engine, binding, target: binding.id, version: () => version, change: () => version++ };
}
const evidence = (id) => ({ status: "completed", kind: "analysis", summary: "已验证", evidenceCallIds: [id] });
const agCall = (id = "a", name = "fe_apply_design", args = { expectedRevision: 1 }) => [
  { type: "TOOL_CALL_START", toolCallId: id, toolCallName: name },
  { type: "TOOL_CALL_ARGS", toolCallId: id, delta: JSON.stringify(args).slice(0, 2) },
  { type: "TOOL_CALL_ARGS", toolCallId: id, delta: JSON.stringify(args).slice(2) },
  { type: "TOOL_CALL_END", toolCallId: id },
];
const end = { type: "RUN_FINISHED" };
const text = { type: "TEXT_MESSAGE_CONTENT", messageId: "m", delta: "完成🐱" };
const encode = (values) => values.map((x) => "data: " + JSON.stringify(x) + "\r\n\r\n").join("");
function mock(...sequences) {
  const sent = [];
  return {
    sent,
    transport: async (body, headers) => {
      sent.push({ body, headers });
      const events = sequences.shift();
      if (!events) throw Error("unexpected request");
      return new Response(encode(events));
    },
  };
}
function run(f, profile, threadId = "t") {
  return f.engine.start({ target: f.target, threadId, prompt: "图表", profile }).done();
}

test("local plan changes and validates a draft with no model, no UI", async () => {
  const f = setup();
  f.engine.registerPlan({
    id: "design",
    steps: [
      { tool: "fe_apply_design", args: (_, __, v) => ({ expectedRevision: v }) },
      { tool: "fe_validate_design", args: () => ({}) },
    ],
    finish: (receipts) => evidence(receipts.at(-1).call.id),
  });
  const t = await f.engine.runPlan(f.target, "design").done();
  assert.equal(t.status, "completed");
  assert.deepEqual(
    t.receipts.map((r) => [r.revision, r.after]),
    [
      [1, 2],
      [2, 2],
    ]
  );
});
test("cross window writes serialize and recheck the revision", async () => {
  const f = setup(),
    invoke = () => f.engine.invoke(f.target, "fe_apply_design", { expectedRevision: 1 }).done();
  const pair = await Promise.all([invoke(), invoke()]);
  assert.deepEqual(pair.map((t) => t.status).sort(), ["completed", "incomplete"]);
  assert.equal(f.version(), 2);
});
test("approval bound to the original version", async () => {
  const f = setup(
    {
      approve: async () => {
        f.change();
        return true;
      },
    },
    {
      tools: [
        {
          name: "publish",
          description: "publish",
          effect: "write",
          parameters: empty,
          execute: () => assert.fail("must not execute"),
        },
      ],
    }
  );
  assert.equal((await f.engine.invoke(f.target, "publish", {}).done()).error, "stale_revision");
});
test("ambiguous write persists operation on restart, archive never replays it", async () => {
  const store = memoryStore();
  let writes = 0;
  const f = setup(
    { store, approve: () => true },
    {
      tools: [
        {
          name: "publish",
          description: "publish",
          effect: "write",
          parameters: empty,
          execute: () => {
            writes++;
            throw Error("lost");
          },
        },
      ],
    }
  );
  const t = await f.engine.invoke(f.target, "publish", {}).done();
  assert.equal(t.status, "unknown");
  const history = createHistory(store);
  assert.equal((await history.unresolved(identity))[0].pending.operationId, t.pending.operationId);
  assert.deepEqual(await history.threads({ ...identity, scope: "other" }), []);
  assert.equal(writes, 1);
});
test("storage failure prevents dispatch", async () => {
  const f = setup({
    store: {
      ...memoryStore(),
      write: async () => {
        throw Error("quota");
      },
    },
  });
  const t = await f.engine.invoke(f.target, "fe_apply_design", { expectedRevision: 1 }).done();
  assert.equal(t.error, "storage_failed");
  assert.equal(f.version(), 1);
});
test("dispose cancels an active remote run and no late event can dispatch", async () => {
  const f = setup();
  const { promise, resolve } = Promise.withResolvers();
  const task = f.engine.start({ target: f.target, prompt: "test", profile: { id: "mock", run: () => promise } });
  await Promise.resolve();
  f.binding.dispose();
  assert.equal((await task.done()).status, "cancelled");
  resolve({ text: "", calls: [{ id: "a", name: "fe_apply_design", args: { expectedRevision: 1 } }] });
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(f.version(), 1);
});
test("SSE boundaries, comments, CRLF, BOM, emoji and multiline data", async () => {
  const bytes = new TextEncoder().encode("\ufeff: keepalive\rid: 5\nevent: test\r\ndata: 猫🐱\r\ndata: 第二行\n\n");
  for (let i = 0; i <= bytes.length; i++) {
    async function* chunks() {
      yield bytes.slice(0, i);
      yield bytes.slice(i);
    }
    assert.deepEqual(await Array.fromAsync(parseSse(chunks())), [{ id: "5", event: "test", data: "猫🐱\n第二行" }]);
  }
});
test("state patches are atomic and reject invalid paths", () => {
  const state = { names: ["a"] };
  const add = { op: "add", path: "/names/-", value: "b" };
  assert.deepEqual(applyStatePatch(state, [add]), { names: ["a", "b"] });
  assert.throws(() => applyStatePatch(state, [add, { op: "remove", path: "/missing" }]));
  assert.throws(() => applyStatePatch(state, [{ op: "add", path: "/__proto__/x", value: "x" }]));
  assert.deepEqual(state, { names: ["a"] });
});
for (const [name, events] of Object.entries({
  dropped: agCall(),
  failed: [...agCall(), { type: "RUN_ERROR" }],
  duplicate: [...agCall(), end, end],
  wrongThread: [...agCall(), { ...end, threadId: "other" }],
  malformed: [...agCall("a", "fe_apply_design", null), end],
  missingEnd: [...agCall().slice(0, -1), end],
  unknownField: [...agCall("a", "fe_apply_design", { expectedRevision: 1, bad: true }), end],
  duplicateId: [...agCall(), ...agCall(), end],
}))
  test("no dispatch on " + name, async () => {
    const f = setup();
    const t = await run(f, moai(mock(events)));
    assert.notEqual(t.status, "completed");
    assert.equal(f.version(), 1);
  });
test("MoAI sends only tool results in continuation, presentation tools never dispatch", async () => {
  const f = setup();
  const m = mock([text, ...agCall("d", "ui_show_chart", { title: "图" }), ...agCall(), end], [text, end]);
  const t = await run(f, moai({ ...m, uiTools: true }));
  assert.equal(t.status, "completed");
  assert.equal(f.version(), 2);
  assert.equal(t.parts.filter((p) => p.kind === "display").length, 1);
  assert.equal(t.receipts.length, 1);
  assert.deepEqual(
    m.sent.map((r) => r.body.messages.map((m) => m.role)),
    [["user"], ["tool"]]
  );
  assert.equal(m.sent[1].body.messages[0].toolCallId, "a");
  assert.equal(m.sent[0].body.tools[0].execute, undefined);
});
test("BI requires current validation evidence and pairs full history on each turn", async () => {
  const f = setup();
  const m = mock(
    [...agCall(), end],
    [...agCall("b", "fe_complete_task", evidence("a")), end],
    [...agCall("c", "fe_validate_design", null), end],
    [...agCall("d", "fe_complete_task", evidence("c")), end]
  );
  const t = await run(f, moaiBi({ ...m, surface: identity.surface, teamId: 1 }));
  assert.equal(t.status, "completed");
  assert.equal(t.runs, 4);
  assert.equal(t.parts.at(-1).text, "已验证");
  assert.deepEqual(
    m.sent[1].body.messages.map((m) => m.role),
    ["user", "assistant", "tool"]
  );
  assert.equal(JSON.parse(m.sent[1].headers["X-Bi-Ai-Page-Context"]).version, 2);
  assert.equal(m.sent[3].body.messages.at(-1).toolCallId, "c");
  assert.equal(JSON.parse(m.sent[2].body.messages.at(-1).content).error, "missing_current_task_evidence");
});
test("BI normal stream end cannot substitute for completion", async () => {
  const f = setup();
  assert.equal(
    (await run(f, moaiBi({ ...mock([text, end]), surface: identity.surface }))).error,
    "missing_task_result"
  );
});
test("AG-UI interrupts resume under a new run and the same thread", async () => {
  const f = setup({ interrupt: (rs) => rs.map((r) => ({ interruptId: r.id, value: true })) });
  const m = mock([{ ...end, outcome: { type: "interrupt", interrupts: [{ id: "i" }] } }], [text, end]);
  assert.equal((await run(f, agUi(m))).status, "completed");
  assert.notEqual(m.sent[0].body.runId, m.sent[1].body.runId);
  assert.equal(m.sent[1].body.resume[0].interruptId, "i");
});
test("loopback HTTP streams real bytes with split UTF-8", async () => {
  const server = createServer((request, response) => {
    request.resume();
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    const buf = Buffer.from(encode([text, end]));
    const offset = buf.indexOf("完") + 1;
    response.write(buf.subarray(0, offset));
    setTimeout(() => response.end(buf.subarray(offset)), 15);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const f = setup();
    const t = await run(f, agUi({ endpoint: "http://127.0.0.1:" + server.address().port }));
    assert.equal(t.status, "completed");
    assert.equal(t.parts[0].text, "完成🐱");
  } finally {
    server.close();
  }
});
const tool = "fe_validate_design";
const delta = (data, reason = null) => ({ choices: [{ index: 0, delta: data, finish_reason: reason }] });
const block = (type, fields = {}) => ({ type, index: 0, ...fields });
const stop = (reason) => [{ type: "message_delta", delta: { stop_reason: reason } }, { type: "message_stop" }];
const gem = (parts) => ({ candidates: [{ index: 0, content: { role: "model", parts }, finishReason: "STOP" }] });
const interfaces = [
  [
    openaiChat,
    [
      delta({ tool_calls: [{ index: 0, id: "c1", function: { name: tool, arguments: "{" } }] }),
      delta({ tool_calls: [{ index: 0, function: { arguments: "}" } }] }, "tool_calls"),
    ],
    [delta({ content: "done" }, "stop"), { choices: [], usage: { total_tokens: 11 } }],
    (body) => assert.equal(body.messages.at(-1).tool_call_id, "c1"),
  ],
  [
    openaiResponses,
    [
      {
        type: "response.completed",
        response: { output: [{ id: "fc1", call_id: "c1", type: "function_call", name: tool, arguments: "{}" }] },
      },
    ],
    [
      { type: "response.output_text.delta", delta: "done" },
      { type: "response.completed", response: { output: [] } },
    ],
    (body) => assert.equal(body.input.at(-1).call_id, "c1"),
  ],
  [
    claude,
    [
      block("content_block_start", { content_block: { type: "tool_use", name: tool, id: "c1", input: {} } }),
      block("content_block_delta", { delta: { type: "input_json_delta", partial_json: "{}" } }),
      block("content_block_stop"),
      ...stop("tool_use"),
    ],
    [
      block("content_block_start", { content_block: { type: "text", text: "" } }),
      block("content_block_delta", { delta: { type: "text_delta", text: "done" } }),
      block("content_block_stop"),
      ...stop("end_turn"),
    ],
    (body) => assert.equal(body.messages.at(-1).content[0].tool_use_id, "c1"),
  ],
  [
    gemini,
    [gem([{ functionCall: { name: tool, args: {}, id: "c1" }, thoughtSignature: "test-hidden" }])],
    [gem([{ text: "done" }])],
    (body) => {
      assert.equal(body.contents.at(-1).parts[0].functionResponse.id, "c1");
      assert.equal(body.contents[1].parts[0].thoughtSignature, "test-hidden");
    },
  ],
];
for (const [factory, first, second, check] of interfaces) {
  test(factory.name + " preserves provider-specific tool continuation", async () => {
    const f = setup();
    const m = mock(first, second);
    const t = await run(f, factory({ ...m, model: "fixture" }));
    assert.equal(t.status, "completed");
    assert.equal(t.receipts.length, 1);
    assert.equal(t.parts.at(-1).text, "done");
    assert(!JSON.stringify(t).includes("test-hidden"));
    check(m.sent[1].body);
  });
  test(factory.name + " ignores incomplete tool streams", async () => {
    const f = setup();
    const m = mock(first.slice(0, -1));
    const t = await run(f, factory({ ...m, model: "fixture" }));
    assert.notEqual(t.status, "completed");
    assert.equal(t.receipts.length, 0);
  });
}
test("restart and reconcile uncertain operations by ID before authorizing another write", async () => {
  const store = memoryStore();
  let writes = 0;
  const tools = [
    {
      name: "publish",
      description: "publish",
      effect: "write",
      parameters: empty,
      execute: () => {
        writes++;
        throw Error("lost response");
      },
    },
  ];
  const a = setup({ store, approve: () => true }, { tools });
  const task = await a.engine.invoke(a.target, "publish", {}).done();
  a.engine.dispose();
  const b = setup({ store, approve: () => true }, { tools });
  assert.equal((await b.engine.invoke(b.target, "publish", {}).done()).error, "verify_operation");
  const updated = await b.engine.reconcile(b.target, async (p) => {
    assert.equal(p.operationId, task.pending.operationId);
    return { ok: true, ticket: 27 };
  });
  assert.equal(updated.receipts[0].result.ticket, 27);
  assert.equal(writes, 1);
  assert.equal((await b.engine.history.unresolved(identity)).length, 0);
});
test("SQLite retains paired BI turns and isolates editor drafts across restart", async () => {
  const { sqliteStore } = await import("../../examples/ai-assistant/sqlite-store.mjs");
  const { mkdtemp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const folder = await mkdtemp(tmpdir() + "/maomi-test-");
  const path = folder + "/archive.sqlite";
  let store = sqliteStore(path);
  try {
    const a = setup({ store });
    const first = mock(
      [...agCall("v1", "fe_validate_design", {}), end],
      [...agCall("c1", "fe_complete_task", evidence("v1")), end]
    );
    assert.equal((await run(a, moaiBi({ ...first, surface: identity.surface }))).status, "completed");
    await a.engine.history.draft(identity, "t").save("draft");
    a.engine.dispose();
    store.close();
    store = sqliteStore(path);
    const b = setup({ store });
    const second = mock([text, end]);
    await run(b, moaiBi({ ...second, surface: identity.surface }));
    const messages = second.sent[0].body.messages;
    assert.equal(messages[2].toolCallId, "v1");
    assert.equal(messages.at(-1).role, "user");
    assert.equal(await b.engine.history.draft(identity, "t").load(), "draft");
    assert.equal(await b.engine.history.draft(identity, "t", "other").load(), null);
    const latest = await b.engine.history.page(identity, "t", undefined, 1);
    assert.equal(latest.items.length, 1);
    assert.equal((await b.engine.history.page(identity, "t", latest.before, 1)).items.length, 1);
  } finally {
    store.close();
    await rm(folder, { recursive: true, force: true });
  }
});
test("an external edit invalidates previous successful evidence", async () => {
  const f = setup();
  const m = mock(
    [...agCall("v", "fe_validate_design", {}), end],
    [...agCall("c", "fe_complete_task", evidence("v")), end],
    [text, end]
  );
  const transport = async (...params) => {
    if (m.sent.length === 1) f.change();
    return m.transport(...params);
  };
  const t = await run(f, moaiBi({ surface: identity.surface, transport }));
  assert.equal(t.status, "incomplete");
  assert.equal(JSON.parse(m.sent[2].body.messages.at(-1).content).error, "missing_current_task_evidence");
});
test("MoAI access-point discovery, session creation, history and bound thread", async () => {
  const { openMoaiSession } = await import("../../src/extensions/chat/ai/protocols.ts");
  const paths = [];
  const { profile, threadId, history } = await openMoaiSession({
    server: "https://example.test",
    appId: "d7",
    entry: "access-point",
    externalUserId: "fixture",
    fetcher: async (url, config) => {
      const path = new URL(url).pathname;
      paths.push(path);
      if (path.endsWith("access-point"))
        return Response.json({
          authMode: "open",
          endpoints: {
            sessions: "/start",
            chat: "/chat",
            messages: "/history/{sessionId}",
          },
        });
      if (path.endsWith("token")) return Response.json({ accessToken: "local-fixture" });
      assert.equal(config.headers.Authorization, "Bearer local-fixture");
      if (path === "/start") return Response.json({ value: "s1" });
      if (path === "/chat") return new Response(encode([text, end]));
      return Response.json({ items: [{ role: "assistant", content: "ok" }] });
    },
  });
  assert.equal((await run(setup(), profile, threadId)).status, "completed");
  assert.equal((await history())[0].content, "ok");
  assert.deepEqual(paths.slice(-3), ["/start", "/chat", "/history/s1"]);
});
test("MoAI separates server approval from local execution", async () => {
  const { openMoaiSession } = await import("../../src/extensions/chat/ai/protocols.ts");
  const requests = [];
  const session = await openMoaiSession({
    server: "https://example.test",
    appId: "sample",
    entry: "internal",
    sessionId: "t",
    token: () => "demo",
    decide: async ({ toolName }) => toolName === "send",
    fetcher: async (url, config) => {
      requests.push({ url, body: JSON.parse(config.body) });
      return url.endsWith("tool-approval")
        ? Response.json({ status: "approved" })
        : new Response(encode([...agCall("c", "call_tool", { toolName: "send", argumentsJson: "{}" }), text, end]));
    },
  });
  const f = setup();
  assert.equal((await run(f, session.profile)).status, "completed");
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1].body, { toolName: "send", approved: true });
  assert.equal(f.version(), 1);
});
test("two observers see the same run, detaching a view does not abort it", async () => {
  const f = setup();
  let attached, second;
  const off = f.engine.observe(f.target, "t", (h) => {
    attached = h;
  });
  const p = run(f, agUi(mock([text, end])));
  off();
  f.engine.observe(f.target, "t", (h) => {
    second = h;
  });
  assert.equal(second, attached);
  assert.equal((await p).status, "completed");
  assert.equal(f.engine.current(f.target, "t"), undefined);
});
test("fork before a selected turn keeps both branches independent", async () => {
  const f = setup(),
    m = mock([text, end], [text, end], [text, end], [text, end]);
  const profile = agUi(m);
  await run(f, profile);
  const second = await run(f, profile);
  const branch = f.engine.fork(f.target, profile, "t", second.id);
  const revised = await run(f, profile, branch);
  assert.equal(revised.parent.taskId, second.id);
  assert.equal(m.sent[2].body.messages.length, 3);
  await run(f, profile);
  assert.equal(m.sent[3].body.messages.length, 5);
  assert.throws(() => f.engine.fork(f.target, moai(m), "t", second.id), /server_fork_required/);
});
test("a late completion cannot overwrite an aborted task", async () => {
  const { promise, resolve } = Promise.withResolvers();
  const f = setup(
    { timeoutMs: 10 },
    { tools: [{ name: "late", effect: "read", description: "late", parameters: empty, execute: () => promise }] }
  );
  const h = f.engine.invoke(f.target, "late", {});
  const t = await h.done();
  assert.equal(t.error, "timeout");
  resolve({ ok: true });
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(h.snapshot(), t);
});
test("batch validation is atomic before first dispatch and tool schemas stay local", async () => {
  const f = setup();
  const m = mock([...agCall(), ...agCall("b", "fe_validate_design", { notInSchema: true }), end]);
  const t = await run(f, moai(m));
  assert.equal(t.error, "invalid_tool_call");
  assert.equal(f.version(), 1);
});
test("MoAI caps five continuation requests and does not dispatch a sixth operation", async () => {
  const f = setup();
  const m = mock(...Array.from({ length: 6 }, (_, i) => [...agCall("c" + i, "fe_validate_design", {}), end]));
  const t = await run(f, moai(m));
  assert.equal(t.receipts.length, 5);
  assert.equal(t.status, "incomplete");
  assert.equal(t.error, "round_limit");
});
test("AG-UI compact chunks retain their current message and call IDs", async () => {
  const f = setup();
  const m = mock(
    [
      { type: "TOOL_CALL_CHUNK", toolCallName: "fe_apply_design", toolCallId: "m1", delta: "{" },
      { type: "TOOL_CALL_CHUNK", delta: '"expectedRevision":1}' },
      end,
    ],
    [
      { type: "TEXT_MESSAGE_CHUNK", messageId: "reply", delta: "已" },
      { type: "TEXT_MESSAGE_CHUNK", delta: "完成" },
      end,
    ]
  );
  const t = await run(f, agUi(m));
  assert.equal(t.status, "completed");
  assert.equal(t.parts.at(-1).text, "已完成");
  assert.equal(t.receipts.length, 1);
});
test("wrong BI surface is rejected before serializing page state", () => {
  const f = setup(),
    m = mock();
  assert.throws(() => run(f, moaiBi({ ...m, surface: "other" })), /surface_mismatch/);
  assert.equal(m.sent.length, 0);
});
test("AG-UI state survives multiple requests and patches apply in order", async () => {
  const f = setup(),
    m = mock(
      [
        { type: "STATE_SNAPSHOT", snapshot: { a: 1 } },
        { type: "STATE_DELTA", delta: [{ op: "replace", path: "/a", value: 2 }] },
        text,
        end,
      ],
      [text, end]
    );
  const p = agUi(m);
  await run(f, p);
  await run(f, p);
  assert.equal(m.sent[1].body.state.a, 2);
});
test("public thinking and compaction milestones never archive private deltas", async () => {
  const f = setup();
  const wire = mock([
    { type: "CUSTOM", name: "maomi.compaction", value: { status: "running" } },
    { type: "CUSTOM", name: "maomi.compaction", value: { status: "done", summary: "PRIVATE" } },
    { type: "REASONING_START" },
    { type: "REASONING_MESSAGE_CONTENT", delta: "PRIVATE" },
    { type: "REASONING_END" },
    { type: "STEP_STARTED", stepName: "lookup" },
    { type: "STEP_FINISHED", stepName: "lookup" },
    text,
    end,
  ]);
  const t = await run(f, agUi({ ...wire, archiveKey: "public" }));
  assert.deepEqual(
    t.parts.map((p) => [p.kind, p.text]),
    [
      ["compaction", "done"],
      ["thinking", "done"],
      ["activity", "done"],
      ["text", text.delta],
    ]
  );
  assert.ok(t.parts[1].ended >= t.parts[1].started);
  assert.ok(!JSON.stringify(await f.engine.history.page(identity, "t")).includes("PRIVATE"));
});
test("summarization uses public turns, retains the current prompt and does not rewrite history", async () => {
  let seen;
  const f = setup({
    historyLimit: 2,
    compactHistory: (turns) => {
      seen = turns;
      return "two earlier turns";
    },
  });
  const wire = mock(...Array.from({ length: 4 }, () => [text, end]));
  const profile = agUi({ ...wire, archiveKey: "public" });
  for (let n = 0; n < 3; n++) await run(f, profile);
  const h = f.engine.start({ target: f.target, threadId: "t", profile, prompt: "continue" });
  const markers = [];
  h.subscribe((s) => markers.push(s.parts[0]?.text));
  const t = await h.done();
  assert.ok(markers.includes("running"));
  assert.deepEqual(seen, [
    { prompt: "图表", answer: text.delta },
    { prompt: "图表", answer: text.delta },
  ]);
  assert.equal(t.parts[0].text, "done");
  assert.deepEqual(
    wire.sent[3].body.messages.map((m) => m.content),
    ["[Conversation summary]\ntwo earlier turns", "图表", text.delta, "continue"]
  );
  assert.equal((await f.engine.history.page(identity, "t")).items.length, 4);
});
test("failed summary falls back to bounded history, ordinary truncation has no success marker", async () => {
  for (const enabled of [true, false]) {
    const f = setup({
      historyLimit: 1,
      compactHistory: enabled
        ? () => {
            throw Error("not available");
          }
        : undefined,
    });
    const wire = mock([text, end], [text, end], [text, end]);
    const profile = agUi(wire);
    await run(f, profile);
    await run(f, profile);
    const task = await run(f, profile);
    assert.equal(task.parts.find((p) => p.kind === "compaction")?.text, enabled ? "failed" : undefined);
    assert.equal(wire.sent[2].body.messages.length, 3);
  }
});
test("cancel during summary prevents provider dispatch and a late success marker", async () => {
  const start = Promise.withResolvers(),
    finish = Promise.withResolvers();
  const f = setup({
    historyLimit: 1,
    compactHistory: () => {
      start.resolve();
      return finish.promise;
    },
  });
  const wire = mock([text, end], [text, end]);
  const profile = agUi(wire);
  await run(f, profile);
  await run(f, profile);
  const h = f.engine.start({ target: f.target, threadId: "t", profile, prompt: "stop" });
  await start.promise;
  h.cancel();
  await h.done();
  finish.resolve("late");
  await new Promise((r) => setImmediate(r));
  assert.equal(h.snapshot().parts[0].text, "cancelled");
  assert.equal(wire.sent.length, 2);
});
test("nested branches survive cache eviction, pagination and restart without copying receipts", async () => {
  const store = memoryStore();
  const f = setup({ store, cacheThreads: 1 });
  const wire = mock(...Array.from({ length: 5 }, () => [text, end]));
  const profile = agUi({ ...wire, archiveKey: "public" });
  const first = await run(f, profile);
  const second = await run(f, profile);
  const branch = await f.engine.branch(f.target, profile, "t", first.id);
  const sibling = await run(f, profile, branch);
  assert.equal(wire.sent[2].body.messages.length, 3);
  const g = setup({ store });
  const newer = await g.engine.branch(g.target, profile, branch, sibling.id, "revise");
  const latest = await run(g, profile, newer);
  const page = await g.engine.history.page(identity, newer, undefined, 1);
  assert.equal(page.items[0].id, latest.id);
  assert.deepEqual(
    (await g.engine.history.page(identity, newer, page.before, 1)).items.map((x) => x.id),
    [first.id]
  );
  assert.deepEqual(
    (await g.engine.history.page(identity, "t")).items.map((x) => x.id),
    [first.id, second.id]
  );
  assert.deepEqual(await g.engine.history.family(identity, newer, "public"), ["t", branch, newer]);
  assert.equal((await store.keys("")).filter((k) => k.includes("/thread/")).length, 4);
  await run(g, profile, branch);
  assert.equal(wire.sent[4].body.messages.length, 5);
  await assert.rejects(g.engine.branch(g.target, moai(wire), "t", first.id), /server_fork_required/);
});
test("a retry cannot silently execute a draft tool and cannot continue a failed answer", async () => {
  const f = setup();
  const wire = mock([{ type: "RUN_ERROR" }], [...agCall(), end]);
  const profile = agUi({ ...wire, archiveKey: "public" });
  const failed = await run(f, profile);
  await assert.rejects(f.engine.branch(f.target, profile, "t", failed.id), /invalid_branch/);
  const revised = await f.engine.branch(f.target, profile, "t", failed.id, "revise");
  const t = await f.engine
    .start({ target: f.target, profile, threadId: revised, prompt: failed.prompt, confirmChanges: true })
    .done();
  assert.equal(t.error, "approval_required");
  assert.equal(f.version(), 1);
});
for (const [factory, events] of [
  [openaiChat, [delta({ reasoning_content: "PRIVATE" }), delta({ content: "public" }, "stop")]],
  [
    openaiResponses,
    [
      { type: "response.output_item.added", item: { type: "reasoning", encrypted_content: "PRIVATE" } },
      {
        type: "response.output_item.done",
        output_index: 0,
        item: { type: "reasoning", encrypted_content: "PRIVATE" },
      },
      { type: "response.output_text.delta", delta: "public" },
      { type: "response.completed", response: {} },
    ],
  ],
  [gemini, [gem([{ thought: true, text: "PRIVATE" }, { text: "public" }])]],
  [
    claude,
    [
      block("content_block_start", { content_block: { type: "thinking", thinking: "" } }),
      block("content_block_delta", { delta: { type: "thinking_delta", thinking: "PRIVATE" } }),
      block("content_block_stop"),
      block("content_block_start", { index: 1, content_block: { type: "text", text: "public" } }),
      block("content_block_stop", { index: 1 }),
      ...stop("end_turn"),
    ],
  ],
]) {
  test(factory.name + " exposes phase timing without reasoning contents", async () => {
    const f = setup();
    const t = await run(f, factory({ ...mock(events), model: "local" }));
    assert.equal(t.status, "completed");
    assert.deepEqual(
      t.parts.map((p) => [p.kind, p.text]),
      [
        ["thinking", "done"],
        ["text", "public"],
      ]
    );
    assert.ok(!JSON.stringify(t).includes("PRIVATE"));
  });
}
const extraInput = {
  files: [
    { id: "file-1", name: "report.png", size: 123, mime: "image/png", thumbnail: "blob:private", url: "private" },
  ],
  references: [
    { kind: "skill", id: "inspect", token: "$inspect" },
    { kind: "mention", id: "sales", token: "@sales" },
  ],
};
test("AG-UI receives message-scoped references and preserves only durable fields on restart", async () => {
  const store = memoryStore(),
    wire = mock([text, end], [text, end]);
  const profile = agUi({ ...wire, archiveKey: "uploads" });
  const f = setup({ store });
  const task = await f.engine
    .start({ target: f.target, profile, threadId: "t", prompt: "$inspect @sales", extras: extraInput })
    .done();
  assert.equal(task.status, "completed");
  assert.equal(wire.sent[0].body.forwardedProps.maomiInputs[0].messageId, task.id);
  assert.deepEqual(task.extras.references, extraInput.references);
  assert.ok(!JSON.stringify(await f.engine.history.page(identity, "t")).includes("private"));
  const g = setup({ store });
  await run(g, profile);
  assert.deepEqual(wire.sent[1].body.forwardedProps.maomiInputs, wire.sent[0].body.forwardedProps.maomiInputs);
  assert.ok(!JSON.stringify(wire.sent).includes("private"));
});
for (const [factory, part] of [
  [openaiChat, { type: "image_url", image_url: { url: "https://example.invalid/temp-preview" } }],
  [openaiResponses, { type: "input_image", file_id: "file-1" }],
  [claude, { type: "image", source: { type: "url", url: "https://example.invalid/temp-preview" } }],
  [gemini, { fileData: { mimeType: "image/png", fileUri: "gs://example/temp-preview" } }],
]) {
  test(
    factory.name + " sends file-only turns through the host resolver, without persisting transport data",
    async () => {
      const f = setup();
      const wire = mock(interfaces.find((x) => x[0] === factory)[2]);
      const profile = factory({
        ...wire,
        model: "local",
        filePart: (f, signal) => {
          assert.equal(f.id, "file-1");
          assert.ok(!signal.aborted);
          return part;
        },
      });
      const t = await f.engine
        .start({ target: f.target, profile, prompt: "", extras: { files: extraInput.files, references: [] } })
        .done();
      assert.equal(t.status, "completed");
      const body = wire.sent[0].body;
      const turn = (body.messages ?? body.contents ?? body.input)[0];
      assert.deepEqual(turn.parts ?? turn.content, [part]);
      assert.ok(!JSON.stringify(t).includes("temp-preview"));
    }
  );
}
test("a missing file resolver fails before dispatch, and a blank attachment ID is rejected", async () => {
  const f = setup(),
    wire = mock();
  const profile = claude({ ...wire, model: "local" });
  const t = await f.engine.start({ target: f.target, profile, prompt: "", extras: extraInput }).done();
  assert.equal(t.error, "file_resolver_required");
  assert.equal(wire.sent.length, 0);
  assert.throws(
    () =>
      f.engine.start({
        target: f.target,
        profile,
        prompt: "",
        extras: { files: [{ ...extraInput.files[0], id: "" }], references: [] },
      }),
    /invalid_file/
  );
});

test("timing neither collects content nor interferes with dispatch on observer failure", async () => {
  const events = [], samples = [];
  let now = 100;
  const profile = measureProfile({
    id: "sample",
    async run(req) {
      now += 20;
      req.emit({ type: "text", delta: "", id: "empty" });
      now += 15;
      req.emit({ type: "text", delta: "草稿", id: "private" });
      req.emit({ type: "text", delta: "稿", id: "private" });
      now += 7;
      return { text: "草稿稿", calls: [] };
    },
  }, value => { samples.push(value); throw Error("observer"); }, () => now);
  const result = await profile.run({ signal: new AbortController().signal, rounds: [{}], emit: e => events.push(e) });
  assert.equal(result.text, "草稿稿");
  assert.equal(events.length, 3);
  assert.deepEqual(samples, [{ round: 2, firstTextMs: 35, elapsedMs: 42, chunks: 2, characters: 3, outcome: "ok" }]);
});

test("cancelled and failed rounds without text never report first token timing", async () => {
  const samples = [];
  const profile = measureProfile({
    id: "sample", async run() { throw Error("disconnected"); },
  }, sample => samples.push(sample));
  const controller = new AbortController();
  for (const abort of [false, true]) {
    if (abort) controller.abort();
    await assert.rejects(profile.run({ signal: controller.signal, rounds: [] }), /disconnected/);
  }
  assert.deepEqual(samples.map(sample => sample.outcome), ["error", "cancelled"]);
  assert.ok(samples.every(sample => sample.firstTextMs === undefined && sample.chunks === 0));
});

test("a severed loopback stream cannot dispatch a partial tool and retry edits once", async () => {
  let requests = 0;
  const server = createServer((request, response) => {
    request.resume();
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    if (++requests === 1) {
      response.write(encode(agCall().slice(0, 3)));
      setTimeout(() => response.destroy(), 10);
    } else if (requests === 2) {
      response.end(encode([...agCall(), end]));
    } else {
      response.end(encode([text, end]));
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const f = setup({ approve: () => true, timeoutMs: 2000 });
  try {
    const profile = agUi({ endpoint: "http://127.0.0.1:" + server.address().port, archiveKey: "public" });
    const failed = await run(f, profile);
    assert.notEqual(failed.status, "completed");
    assert.equal(f.version(), 1);
    assert.equal(failed.receipts.length, 0);
    const threadId = await f.engine.branch(f.target, profile, "t", failed.id, "revise");
    const retry = await f.engine.start({ target: f.target, profile, threadId, prompt: failed.prompt, confirmChanges: true }).done();
    assert.equal(retry.status, "completed");
    assert.equal(f.version(), 2);
    assert.equal(retry.receipts.length, 1);
    assert.equal(requests, 3);
  } finally {
    f.engine.dispose();
    server.close();
  }
});
