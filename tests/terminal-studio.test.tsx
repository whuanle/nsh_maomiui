import { expect, open, test } from "nsh/test";
import {
  createTerminalSession, isTerminalPaste,
  type TerminalTransport, type TerminalEvents, type TerminalSize,
} from "maomi-ui-terminal";

function fixture(owned: boolean) {
  let listener!: TerminalEvents;
  const actions: string[] = [];
  const size = { cols: 80, rows: 24 };
  const transport: TerminalTransport = {
    subscribe(events) { listener = events; return () => actions.push("unsubscribe"); },
    write(data) { actions.push("write " + data); },
    resize(next: TerminalSize) { actions.push("resize " + next.cols); },
    close() { actions.push("close"); },
  };
  const session = createTerminalSession(owned ? { create: () => transport } : { transport }, size, {
    output: data => actions.push("output " + data),
    exit: result => actions.push("exit " + result.code),
    error: error => actions.push(String(error)),
  });
  return { listener, session, actions };
}

test("owned terminals stop once and reject queued output and input after disposal", () => {
  const { session, actions, listener } = fixture(true);
  session.resize({ cols: 80, rows: 24 });
  session.resize({ cols: 0, rows: 24 });
  session.resize({ cols: 120, rows: 24 });
  session.input("中文");
  session.interrupt();
  listener.output("pending");
  session.dispose();
  session.dispose();
  listener.output("late");
  listener.exit({ code: 9 });
  session.input("late");
  session.flush();
  expect(actions).toEqual(["resize 120", "write 中文", "write \x03", "unsubscribe", "close"]);
});

test("borrowed terminals detach without killing the process and drain output before exit", () => {
  const { session, actions, listener } = fixture(false);
  listener.output("\x1b[");
  listener.output("31m✓");
  listener.exit({ code: 9 });
  session.dispose();
  expect(actions).toEqual(["resize 80", "unsubscribe", "output \x1b[31m✓", "exit 9"]);
  const external = fixture(false);
  external.session.dispose();
  expect(external.actions).toEqual(["resize 80", "unsubscribe"]);
  expect(isTerminalPaste("\r")).toBe(false);
  expect(isTerminalPaste("dir\r")).toBe(true);
  expect(isTerminalPaste("\x1b[200~test\x1b[201~")).toBe(true);
});

test("Ctrl+C preempts a large queued write, while literal embedded ETX and other panes stay intact", () => {
  const left = fixture(true);
  const right = fixture(true);
  left.listener.output("unpainted".repeat(100000));
  right.listener.output("right");
  left.session.input("\x03");
  left.session.flush();
  right.session.flush();
  expect(left.actions).toEqual(["write \x03"]);
  expect(right.actions).toEqual(["output right"]);
  left.listener.output("next prompt");
  left.session.input("\x1b[200~literal\x03\x1b[201~");
  left.session.flush();
  expect(left.actions).toEqual(["write \x03", "write \x1b[200~literal\x03\x1b[201~", "output next prompt"]);
  left.session.dispose();
  right.session.dispose();
});

test("a flow-controlled session cancels pending frames before ETX without erasing a synchronous reply", () => {
  let listener!: TerminalEvents;
  const actions: string[] = [];
  const transport: TerminalTransport = {
    subscribe(events) { listener = events; return () => {}; },
    write() { throw Error("interrupt used normal input"); },
    resize() {}, close() {},
    interrupt() { actions.push("interrupt"); listener.output("prompt", () => actions.push("ack prompt")); },
  };
  const session = createTerminalSession({ transport }, { cols: 90, rows: 28 }, {
    output(text) { actions.push(text); }, exit() {}, error(cause) { throw cause; },
  });
  listener.output("one", () => actions.push("ack one"));
  expect(actions).toEqual([]);
  session.flush();
  listener.output("stale", () => actions.push("discard stale"));
  session.interrupt();
  session.flush();
  expect(actions).toEqual(["one", "ack one", "interrupt", "discard stale", "prompt", "ack prompt"]);
  session.dispose();
});

test("studio uses local logs without a shell and keeps pane buffers separate", async () => {
  const app = await open("../cases/terminal-studio-case.tsx", { platform: "windows", width: 940, height: 720 });
  if (!app.shows("id:terminal-studio")) {
    expect(app.shows("text:/当前宿主|desktop host/")).toBe(true);
    return;
  }
  expect(app.shows("id:terminal-start-1")).toBe(false);
  await app.press("id:terminal-log-1");
  await app.rightClick("id:terminal-menu-trigger-1");
  await app.press("id:terminal-search-action-1");
  await app.type("id:terminal-query-1", "00038");
  await app.waitFor("text:/00038/");
  await app.press("id:terminal-resume-1");
  await app.press("id:terminal-tab-2");
  await app.press("id:terminal-find-2");
  await app.waitFor("id:terminal-query-2");
  expect(app.texts("id:terminal-results-2").join("")).not.toContain("00038");
  await app.press("id:terminal-resume-2");
  await app.press("id:terminal-split");
  expect(app.shows("id:terminal-screen-1")).toBe(true);
  expect(app.shows("id:terminal-screen-2")).toBe(true);
});

test("typed shell syntax stays literal and cancelling a multiline paste preserves the unsent draft", async () => {
  const app = await open("./terminal-session.fixture.tsx", { platform: "windows", width: 980, height: 730 });
  if (!app.shows("id:terminal-studio")) return;
  await app.press("id:terminal-start-1");
  const input = "id:terminal-command-1";
  const command = "printf '%s' 中文🐱\necho test";
  await app.paste(input, { text: command });
  expect(app.value(input)).toBe(command);
  await app.press("id:terminal-run-1");
  await app.waitFor("确认粘贴？");
  await app.press("取消");
  expect(app.texts("id:received")[0]).toBe("Wire ");
  expect(app.value(input)).toBe(command);
  await app.press("id:terminal-run-1");
  await app.press("继续");
  expect(app.texts("id:received")[0]).toBe("Wire " + JSON.stringify("printf '%s' 中文🐱\recho test\r"));
  expect(app.value(input)).toBe("");
  await app.type(input, "echo 'hello'");
  expect(app.value(input)).toBe("echo 'hello'");
});

test("a synchronous exit detaches once and subscription errors release owned transports", () => {
  let closed = 0;
  let detached = 0;
  const earlier: TerminalTransport = {
    write() {}, close() { closed++; }, resize() {},
    subscribe(events) { events.exit({ code: 7 }); return () => { detached++; }; },
  };
  const result: number[] = [];
  const listeners: TerminalEvents = { exit({ code }) { result.push(code ?? -1); }, output() {}, error() {} };
  const size = { cols: 80, rows: 24 };
  const session = createTerminalSession({ transport: earlier }, size, listeners);
  session.dispose();
  expect(result).toEqual([7]);
  expect(detached).toBe(1);
  expect(closed).toBe(0);
  try {
    createTerminalSession({ create: () => ({ ...earlier, subscribe() { throw Error("offline"); } }) }, size, listeners);
  } catch (error) {
    expect(String(error)).toContain("offline");
  }
  expect(closed).toBe(1);
});
