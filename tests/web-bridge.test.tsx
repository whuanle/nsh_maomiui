import { test, expect } from "nsh/test";
import { createWebPage, type WebMessageError } from "maomi-ui-webview";
import { createWebBridge, webCommand } from "maomi-ui-webview/bridge";

function text(value: unknown) {
  if (typeof value !== "string" || value.length > 32) throw TypeError();
  return value;
}

test("named web commands use an explicit allowlist, validate data and isolate separate documents", async () => {
  const calls: string[] = [];
  const messages: string[] = [];
  const setup = () => createWebBridge({
    render: ({head}) => head,
    commands: {
      echo: webCommand(text, input => {
        calls.push(input);
        return { answer: input };
      }),
    },
  });
  const bridge = setup();
  const other = setup();
  expect(bridge.document.html.includes("default-src 'none'")).toBe(true);
  bridge.document.connect(data => messages.push(data));
  const { channel, type } = JSON.parse(messages.shift()!);
  expect(type).toBe("ready");
  other.document.connect(data => messages.push(data));
  expect(JSON.parse(messages.shift()!).channel === channel).toBe(false);
  const invoke = (name: string, args: unknown) => JSON.stringify({
    channel, id: "page-1", type: "request", payload: { name, args },
  });
  await other.document.receive(invoke("echo", "wrong page"));
  expect(messages.length).toBe(0);
  for (const name of ["__proto__", "toString", "constructor", "run", "echo"]) {
    await bridge.document.receive(invoke(name, name === "echo" ? 123 : "blocked"));
    expect(JSON.parse(messages.shift()!).error).toBe("rejected");
  }
  await bridge.document.receive(invoke("echo", "猫 UI"));
  expect(JSON.parse(messages.shift()!).payload).toEqual({ answer: "猫 UI" });
  expect(calls).toEqual(["猫 UI"]);
  bridge.close();
  await bridge.document.receive(invoke("echo", "closed"));
  expect(calls.length).toBe(1);
  other.close();
});

test("web calls correlate reordered replies, validate results and propagate abort on close", async () => {
  const frames: string[] = [];
  const bridge = createWebBridge({ render: ({ head }) => head, commands: {} });
  const page = createWebPage({ kind: "document", title: "Test", document: bridge.document });
  expect(page.props.allowNavigation).toEqual([]);
  expect(page.load("https://example.org")).toBe(false);
  bridge.document.connect(frame => frames.push(frame));
  const call = (arg: string) => bridge.call("read", arg, text).catch((e: WebMessageError) => e.code);
  const first = call("one"), second = call("two");
  const reply = (n: number, payload: unknown) => {
    const { id, channel } = JSON.parse(frames[n]);
    return bridge.document.receive(JSON.stringify({ channel, type: "reply", id, payload }));
  };
  expect(JSON.parse(frames[1]).payload).toEqual({ name: "read", args: "one" });
  await reply(2, "second");
  await reply(1, 123);
  expect(await second).toBe("second");
  expect(await first).toBe("malformed");
  const outstanding = call("late");
  page.dispose();
  expect(await outstanding).toBe("closed");
  expect(await call("again")).toBe("closed");
});
