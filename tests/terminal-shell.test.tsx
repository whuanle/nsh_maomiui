import { expect, test } from "nsh/test";
import { createTerminalPane, terminalAnsiColors, type TerminalEvents } from "maomi-ui-terminal";
import { blank, destination, endpoint, issue, validProfiles } from "../apps/terminal-studio/shell/Profiles";
import { createSshStartup } from "../apps/terminal-studio/shell/SshStartup";

test("macOS LAN retry only applies to a first, unprompted network failure", () => {
  const host = "192.168.0.10";
  const route = "ssh: connect to host " + host + " port 22: No route to host\r\n";
  const failed = { code: 255 };
  const ssh = createSshStartup({ ...blank, host }, true);
  ssh.begin();
  ssh.output("ss");
  ssh.output(route.slice(2));
  ssh.exit(failed);
  expect(ssh.pending()).toBe(true);
  ssh.begin();
  ssh.output(route);
  ssh.exit(failed);
  expect(ssh.pending()).toBe(false);
  expect(ssh.hint()).toContain("本地网络");
  for (const first of ["The authenticity of host 'test' can't be established.", "Enter passphrase for key",
    "Permission denied", "banner\n", "ssh: connect to host 192.168.0.10 port 22: Connection refused\n"]) {
    const blocked = createSshStartup({ ...blank, host }, true);
    blocked.begin();
    blocked.output(first);
    blocked.output(route);
    blocked.exit(failed);
    expect(blocked.pending()).toBe(false);
  }
  for (const [target, mac, typed] of [[host, false, false], [host, true, true], ["203.0.113.1", true, false]] as const) {
    const other = createSshStartup({ ...blank, host: target }, mac);
    other.begin();
    if (typed) other.input(false);
    other.output(route.replace(host, target));
    other.exit(failed);
    expect(other.pending()).toBe(false);
  }
});

test("host verification, DNS, and refused connections have distinct SSH startup feedback", () => {
  const ssh = createSshStartup({ ...blank, host: "station.local" }, true);
  ssh.begin();
  ssh.output("\rThe authent");
  ssh.output("icity of host 'station.local' can't be established.");
  expect(ssh.phase()).toBe("fingerprint");
  ssh.input(false);
  expect(ssh.phase()).toBe("fingerprint");
  ssh.input(true);
  expect(ssh.phase()).toBe("interactive");
  ssh.begin();
  ssh.output("ssh: connect to host station.local port 22: Connection refused\r\n");
  ssh.exit({ code: 255 });
  expect(ssh.hint()).toContain("拒绝连接");
  expect(ssh.pending()).toBe(false);
  ssh.begin();
  ssh.output("ssh: Could not resolve hostname station.local: Unknown host\r\n");
  ssh.exit({ code: 255 });
  expect(ssh.hint()).toContain("DNS");
});

test("adaptive ANSI palettes keep all 16 foregrounds readable on the shell's default backgrounds", () => {
  function luminance(hex: string) {
    const [r, g, b] = [1, 3, 5].map(offset => {
      const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  for (const theme of ["light", "dark"] as const) {
    expect(terminalAnsiColors(theme, "classic")).toBe(null);
    const bg = luminance(theme === "dark" ? "#101319" : "#ffffff");
    for (const preset of ["vivid", "soft"] as const) {
      const colors = terminalAnsiColors(theme, preset)!;
      expect(colors).toHaveLength(16);
      expect(new Set(colors).size).toBe(16);
      for (const hex of colors) {
        const fg = luminance(hex);
        expect((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05) >= 4.5).toBe(true);
      }
    }
  }
});

test("SSH destinations contain only a user, host and optional port", () => {
  expect(destination("host-dev")).toEqual({ ...blank, host: "host-dev" });
  const target = destination(" ssh://dev@[::1]:2022 ");
  expect(target).toEqual({ ...blank, user: "dev", host: "::1", port: "2022" });
  expect(endpoint(target!)).toBe("dev@[::1]:2022");
  for (const input of ["", "-v", "a;cd", "user@foo:0", "host:65536", "user:pass@host",
    "ssh host", "ssh://dev@host/path", "a\nb", "bad@:22", "[bad:::host]", "1@a -p 90"]) {
    expect(destination(input)).toBe(undefined);
  }
  expect(validProfiles([{ ...target, identity: "~/.ssh/id user" }])).toBe(true);
  expect(validProfiles([{ ...target, password: "should not be stored" }])).toBe(false);
  expect(validProfiles([{ ...target, identity: "relative" }])).toBe(false);
  expect(issue({ ...blank, host: "lab", port: "65535", user: "alice" })).toBe("");
});

test("a pane waits for its grid, keeps output across exits and creates a fresh PTY on restart", async () => {
  const calls: string[] = [];
  const events: TerminalEvents[] = [];
  let text = "";
  const pane = createTerminalPane(size => {
    calls.push("open " + size.cols);
    return {
      subscribe(listener) { events.push(listener); return () => calls.push("unsubscribe"); },
      resize(next) { calls.push("resize " + next.cols); },
      write(value) { calls.push("write " + value); },
      close() { calls.push("close"); },
    };
  });
  pane.start();
  pane.resize({ cols: 0, rows: 1 });
  pane.resize({ cols: 92, rows: 20 });
  expect(calls).toEqual([]);
  pane.bind({ focus() {}, write(data) { text += data; }, text: async () => text, reset() { text = ""; } });
  pane.start();
  pane.resize({ cols: 92, rows: 20 });
  pane.resize({ cols: 112, rows: 24 });
  pane.input("one");
  events[0].output("first");
  await pane.preserve();
  expect(pane.checkpoint()).toBe("first");
  await pane.inspect();
  events[0].output(" second");
  events[0].exit({ code: 9 });
  expect(pane.phase()).toBe("exited");
  expect(pane.result()?.code).toBe(9);
  expect(pane.snapshot()).toBe("first");
  expect(pane.changed()).toBe(true);
  expect(text).toBe("first second");
  pane.start();
  expect(pane.snapshot()).toBe(undefined);
  expect(pane.checkpoint()).toBe(undefined);
  expect(pane.result()).toBe(undefined);
  events[0].output("late output");
  pane.interrupt();
  pane.close();
  pane.dispose();
  pane.start();
  expect(text).toBe("");
  expect(calls).toEqual(["open 92", "resize 112", "write one", "unsubscribe",
    "open 112", "write \x03", "unsubscribe", "close"]);
});

test("launch failure and late reads cannot restore text after a clear or disposal", async () => {
  const pane = createTerminalPane(() => { throw Error("unavailable"); });
  pane.bind({ focus() {}, write() {}, text: async () => "old", reset() {} });
  pane.start();
  pane.resize({ rows: 12, cols: 40 });
  expect(pane.phase()).toBe("failed");
  expect(pane.error()).toContain("unavailable");
  const pending = pane.preserve();
  pane.clear();
  await pending;
  expect(pane.checkpoint()).toBe(undefined);
  const previous = pane.inspect();
  pane.dispose();
  await previous;
  expect(pane.snapshot()).toBe(undefined);
});
