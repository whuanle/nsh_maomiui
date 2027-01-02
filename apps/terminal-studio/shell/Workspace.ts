import { batch, cleanup, colorScheme, computed, effect, keymap, platform, signal, token } from "nsh";
import { usePersistentState } from "maomi-ui";
import { createTerminalPane, isTerminalPaste, terminalAnsiColors, type TerminalColorPreset, type TerminalPalette } from "maomi-ui-terminal";
import { openDesktopPty } from "../../../examples/terminal/bridge";
import { blank, destination, endpoint, issue, validProfiles, type Profile } from "./Profiles";
import { createSshStartup } from "./SshStartup";

export const shell = platform.os === "macos" ? "zsh" : platform.os === "windows" ? "CMD" : "sh";
function createTab(id: number, profile: Profile | undefined, selected: () => boolean) {
  const unread = signal(false);
  const ssh = profile && createSshStartup(profile, platform.os === "macos");
  const pane = createTerminalPane(size => openDesktopPty(size, profile), data => {
    ssh?.output(data);
    if (!selected()) unread.set(true);
  }, ssh?.exit);
  const commands = signal(!profile);
  const draft = signal("");
  const title = profile ? profile.name || endpoint(profile) : "本地终端 " + id;
  function start() {
    if (pane.active()) return;
    draft.set("");
    unread.set(false);
    commands.set(!profile);
    ssh?.begin();
    pane.start();
  }
  function status() {
    const result = pane.result();
    if (pane.phase() === "failed") return "启动失败";
    if (pane.phase() === "closed") return "已断开";
    if (pane.paused()) return "输出已暂停";
    if (ssh?.pending()) return "等待重连";
    if (result) return result.signal || (profile && result.code === 255 ? "SSH 连接失败 · " : "") + "退出码 " + result.code;
    if (ssh?.phase() === "connecting") return "正在连接 SSH";
    if (ssh?.phase() === "fingerprint") return "等待核对主机指纹";
    return pane.phase() === "running" ? (profile ? "SSH 客户端运行中" : "正在运行") : "正在启动";
  }
  return { id, profile, title, pane, ssh, draft, unread, commands, status, start, selected };
}
export type Tab = ReturnType<typeof createTab>;
type Prompt = { title: string; description: string; confirm: () => void };

export function useWorkspace() {
  const profiles = usePersistentState<Profile[]>("terminal.ssh", [], { debounce: 0, validate: validProfiles });
  const editable = () => profiles.ready() && (!profiles.error() || profiles.dirty());
  const colorsOpen = signal(false);
  const colors = usePersistentState<TerminalColorPreset>("terminal.colors", "vivid", {
    debounce: 0, validate: value => value === "vivid" || value === "soft" || value === "classic",
  });
  const palette = computed<TerminalPalette>(() => ({
    background: token("background"), foreground: token("foreground"),
    ansi: terminalAnsiColors(colorScheme(), colors.value()),
  }));
  const tabs = signal<Tab[]>([]);
  const current = signal<Tab>();
  const peer = signal<Tab>();
  const visible = (tab: Tab) => tab.selected() || peer() === tab;
  const font = signal(14);
  const prompt = signal<Prompt>();
  const editor = signal<{ value: Profile; original?: Profile }>();
  const modal = () => !!prompt() || !!editor() || colorsOpen();
  const message = signal("");
  const address = signal("");
  let serial = 0;
  let previous: Tab | undefined;

  function select(tab: Tab, focus = true) {
    if (!tabs().includes(tab)) return;
    batch(() => {
      if (tab !== current()) {
        previous = current();
        if (tab === peer()) peer.set(current());
        current.set(tab);
      }
      tab.unread.set(false);
      if (focus) tab.pane.focus();
    });
  }
  function add(profile?: Profile) {
    if (profile && issue(profile)) { message.set(issue(profile)); return; }
    const id = ++serial;
    const tab = createTab(id, profile, () => current()?.id === id);
    batch(() => {
      message.set("");
      tabs.update(list => [...list, tab]);
      select(tab);
      tab.start();
    });
    return tab;
  }
  function quick() {
    if (!address().trim()) { edit(); return; }
    const target = destination(address());
    if (!target) { message.set("请输入 user@host:port 或主机名，IPv6 地址请用方括号包住。"); return; }
    address.set("");
    add(target);
  }
  function split() {
    const active = current();
    if (!active) return;
    if (peer()) peer.set(undefined);
    else if (tabs().length === 1) {
      add();
      peer.set(active);
      return;
    } else {
      peer.set(previous && tabs().includes(previous) && previous !== active ? previous : tabs().find(t => t !== active));
    }
    active.pane.focus();
  }
  function end(tab: Tab, remove = false) {
    function finish() {
      tab.draft.set("");
      if (!remove) { tab.pane.close(); return; }
      const index = tabs().indexOf(tab);
      const rest = tabs().filter(t => t !== tab);
      batch(() => {
        if (tab.selected()) {
          current.set(peer() ?? rest[Math.min(index, rest.length - 1)]);
          peer.set(undefined);
        } else if (tab === peer()) peer.set(undefined);
        if (tab === previous) previous = undefined;
        tabs.set(rest);
        tab.pane.dispose();
        current()?.unread.set(false);
      });
    }
    if (tab.pane.active()) {
      prompt.set({ title: remove ? "关闭标签页？" : "断开会话？",
        description: "将结束「" + tab.title + "」和当前前台任务。", confirm: finish });
    } else finish();
  }
  function submit(tab: Tab, data: string, command = false) {
    const pane = tab.pane;
    if (!data || !visible(tab) || modal() || pane.phase() !== "running" || pane.snapshot() !== undefined) return;
    if (pane.paused() && data !== "\x03") return;
    const send = () => {
      if (pane.phase() !== "running") return;
      let payload = data;
      if (command) {
        payload = data.replace(/\r\n?|\n/g, "\r");
        if (!payload.endsWith("\r")) payload += "\r";
        tab.draft.set("");
      }
      tab.ssh?.input(/[\r\n]/.test(payload));
      pane.input(payload);
      if (command) select(tab);
    };
    if (isTerminalPaste(data) || (command && /[\r\n\x1b]/.test(data))) {
      prompt.set({ title: "确认粘贴？", description: "粘贴到「" + tab.title + "」的内容可能包含立即执行的命令。", confirm: send });
    } else send();
  }
  function edit(original?: Profile, value = original ?? blank) {
    message.set("");
    editor.set({ original, value });
  }
  function save(target: Profile) {
    const original = editor()?.original;
    if (!editable() || issue(target)) return;
    profiles.update(list => original ? list.map(item => item === original ? target : item) : [...list, target]);
    editor.set(undefined);
  }
  function forget(target: Profile) {
    editor.set(undefined);
    prompt.set({ title: "删除 SSH 收藏？", description: "将移除「" + (target.name || endpoint(target)) + "」，已打开的会话不受影响。",
      confirm: () => profiles.update(list => list.filter(p => p !== target)) });
  }
  function find(tab = current()) {
    if (!tab) return;
    if (tab.pane.snapshot() === undefined) void tab.pane.inspect();
    else { tab.pane.resume(); tab.pane.focus(); }
  }
  function move(delta: number) {
    const list = tabs();
    const tab = current();
    if (tab) select(list[(list.indexOf(tab) + delta + list.length) % list.length]);
  }
  // Leave Ctrl+W, Ctrl+T and Ctrl+F available to programs on non-Mac hosts.
  const mod = platform.os === "macos" ? "mod+" : "ctrl+shift+";
  effect(() => {
    if (modal()) return;
    cleanup(keymap.bind({
      [mod + "t"]: () => { add(); }, [mod + "w"]: () => { const tab = current(); if (tab) end(tab, true); },
      [mod + "n"]: () => edit(), [mod + "f"]: () => find(),
      "ctrl+tab": () => move(1), "ctrl+shift+tab": () => move(-1),
    }, { when: "always" }));
  });
  cleanup(() => { for (const tab of tabs()) tab.pane.dispose(); });
  add();
  return {
    tabs, current, peer, visible, font, address, message, prompt, editor, profiles, editable, colorsOpen, colors, palette, modal,
    select, add, quick, split, end, submit, edit, save, forget, find,
  };
}
export type Workspace = ReturnType<typeof useWorkspace>;
