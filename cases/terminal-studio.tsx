import * as css from "./terminal-studio.css.ts";
import { cleanup, Clipboard, computed, platform, Scroll, signal, Text, View, type JSX } from "nsh";
import { Input } from "nsh/base";
import { Button, ContextMenu, Dialog, TextField, typography, useI18n, useTheme } from "maomi-ui";
import { PlatformGate } from "maomi-ui/platform";
import {
  canMountTerminal, createTerminalSession, isTerminalPaste, Terminal,
  type TerminalRef, type TerminalSession, type TerminalSize, type TerminalTransport,
} from "maomi-ui-terminal";

/** Output only. The log toolbar never gets a TerminalRef or access to a PTY. */
export interface TerminalLogPane {
  id: string;
  ready: () => boolean;
  visible: () => boolean;
  write: (data: string) => void;
  clear: () => void;
  /** Read the displayed log again when resizing changes the number of columns. */
  redraw?: () => string;
  onClear?: () => void;
}
interface StudioProps {
  create?: (size: TerminalSize) => TerminalTransport;
  logToolbar?: (pane: TerminalLogPane) => JSX.Element;
  screenHeight?: number;
  logHint?: string;
  ansi?: (dark: boolean) => string[];
}

export function TerminalStudio(props: StudioProps = {}) {
  const i18n = useI18n();
  return <PlatformGate feature={canMountTerminal}
    fallback={<Text>{i18n.locale().startsWith("zh") ? "当前宿主未提供终端，请用桌面版本。" : "Use a desktop host with terminal support."}</Text>}
    render={() => <Desk {...props} />} />;
}

function Desk(props: StudioProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const split = signal(false);
  const font = signal(14);
  const customFont = signal(false);
  const family = platform.os === "macos" ? "Menlo" : platform.os === "windows" ? "Consolas" : "DejaVu Sans Mono";
  const roomy = signal(false);
  const night = signal(true);
  const current = signal(0);
  const row = css.row;
  const ink = () => theme.appearance === "highContrast" ? theme.tokens.text : night() ? "#d8ede9" : "#163139";
  const paper = () => theme.appearance === "highContrast" ? theme.tokens.base : night() ? "#10252c" : "#f3f9f9";
  const caption = () => css.caption(theme);
  function pane(index: number) {
    const id = String(index + 1);
    const selected = () => index === current();
    const visible = () => selected() || split();
    const running = signal(false);
    const status = signal("");
    const draft = signal("");
    const snapshot = signal<string | null>(null);
    const query = signal("");
    const unread = signal(false);
    const approve = signal<null | { action: "close" } | { action: "paste"; data: string; command: boolean }>(null);
    const grid = signal({ cols: 80, rows: 24 });
    let ref: TerminalRef | undefined;
    let session: TerminalSession | undefined;
    let generation = 0;
    let logs = 0;
    const ready = signal(false);
    let composing = false;
    const editing = signal(false);
    const menuOpen = signal(false);
    const write = (data: string) => {
      if (!selected() || snapshot() !== null) unread.set(true);
      ref?.write(data);
    };
    function append(count: number) {
      if (running()) return;
      const rows = [];
      for (let i = 0; i < count; i++) {
        const n = ++logs;
        rows.push("\x1b[36m" + String(n).padStart(5, "0") + "\x1b[0m   " +
          (n % 12 === 0 ? "\x1b[33mWAIT\x1b[0m  " + t("等待索引", "Waiting for index") :
            "\x1b[32mDONE\x1b[0m  " + t("构建完成", "Build complete")) + "   /local/" + id + "/chunk-" + n + "\r\n");
      }
      write(rows.join(""));
    }
    const resume = () => {
      generation++;
      snapshot.set(null);
      query.set("");
      unread.set(false);
      ref?.focus();
    };
    function close() {
      session?.dispose();
      session = undefined;
      running.set(false);
      draft.set("");
      approve.set(null);
      status.set(t("已关闭", "Closed"));
    }
    cleanup(() => { generation++; session?.dispose(); });
    function start() {
      if (running() || !props.create) return;
      session?.dispose();
      ref?.reset();
      resume();
      status.set("");
      running.set(true);
      try {
        session = createTerminalSession({ create: props.create }, grid(), {
          output: write,
          error: error => status.set(String(error)),
          exit(result) {
            status.set(result.error || result.signal || t("退出码 ", "Exit ") + String(result.code));
            running.set(false);
            draft.set("");
            approve.set(null);
          },
        });
        ref?.focus();
      } catch (error) {
        running.set(false);
        status.set(t("启动失败 · ", "Launch failed · ") + String(error));
      }
    }
    function submit(data: string, command = false) {
      if (!session?.active || approve()) return;
      // Preserve the terminal's bracketed-paste protocol. Only the editable command field
      // converts pasted line endings to Return, once the user explicitly approves.
      let payload = data;
      if (command) {
        payload = data.replace(/\r\n?|\n/g, "\r");
        if (!payload.endsWith("\r")) payload += "\r";
      }
      if (isTerminalPaste(data) || (command && /[\r\n\x1b]/.test(data))) {
        approve.set({ action: "paste", data: payload, command });
        return;
      }
      session.input(payload);
      if (command) draft.set("");
    }
    async function inspect() {
      const request = ++generation;
      session?.flush();
      try {
        const text = await ref?.text();
        if (request === generation && text !== undefined) {
          snapshot.set(text.trimEnd());
          unread.set(false);
        }
      } catch (error) { if (request === generation) status.set(String(error)); }
    }
    const matches = computed(() => {
      const term = query().trim().toLowerCase();
      return (snapshot() || "").split("\n").filter(line => line.toLowerCase().includes(term));
    });
    const shown = () => matches().slice(-100).join("\n");
    const copy = async () => {
      const stamp = generation;
      try {
        const result = await Clipboard.writeText(shown());
        if (stamp === generation) status.set(result === "written" ? t("已复制", "Copied")
          : result === "requested" ? t("已请求复制", "Copy requested") : t("复制失败", "Copy failed"));
      } catch { if (stamp === generation) status.set(t("复制失败", "Copy failed")); }
    };
    const activate = () => {
      current.set(index);
      if (snapshot() === null) unread.set(false);
    };
    const clear = () => {
      session?.flush();
      ref?.reset();
      logs = 0;
      resume();
    };
    const send = () => {
      if (composing || !draft() || !session?.active) return;
      submit(draft(), true);
      if (!approve()) ref?.focus();
    };
    const output: TerminalLogPane = { id, ready, visible, write, clear };
    const logToolbar = !props.create && props.logToolbar?.(output);
    const clearBuffer = () => { output.onClear?.(); clear(); };
    return {
      tab: () => <Button testID={"terminal-tab-" + id} label={t("会话 ", "Session ") + id + (unread() ? " •" : "")}
        selected={selected()} appearance={selected() ? "primary" : "secondary"}
        onPress={() => { activate(); if (snapshot() === null) ref?.focus(); }} />,
      view: () => (
        <View style={{ ...css.panel(theme), display: visible() ? "flex" : "none", borderColor: selected() ? theme.tokens.accent : theme.tokens.border }} onFocusIn={activate}>
          <View style={row}>
            <ContextMenu testID={"terminal-menu-" + id} open={menuOpen()} onOpenChange={menuOpen.set}
              items={[
                { id: "search", label: t("查找与复制", "Find and copy"), testID: "terminal-search-action-" + id },
                { id: "clear", label: t("清空缓冲区", "Clear buffer"), testID: "terminal-clear-action-" + id },
              ]} onSelect={key => key === "search" ? void inspect() : clearBuffer()}
              trigger={<Button testID={"terminal-menu-trigger-" + id} appearance="subtle" size="small"
                label={id + "   " + (running() ? "Shell" : t("只读终端", "Read only")) + "   ⋯"}
                onPress={() => menuOpen.set(true)} />} />
            <Text testID={"terminal-size-" + id} style={caption()}>{grid().cols + " × " + grid().rows}</Text>
            <View style={css.fill} />
            {running() ? <>
              <Button testID={"terminal-break-" + id} label="Ctrl+C" size="small" appearance="secondary"
                onPress={() => { session?.interrupt(); ref?.focus(); }} />
              <Button testID={"terminal-close-" + id} label={t("关闭", "Close")} size="small" appearance="secondary"
                onPress={() => approve.set({ action: "close" })} />
            </> : logToolbar ? null : <>
              <Button label={t("追加日志", "Append log")} size="small" appearance="secondary"
                testID={"terminal-log-" + id} onPress={() => append(32)} />
              {props.create ? <Button testID={"terminal-start-" + id} label={t("启动 Shell", "Start shell")} size="small"
                onPress={start} /> : null}
            </>}
          </View>
          {logToolbar}
          <View style={{ ...css.rounded, height: props.screenHeight ?? css.rounded.height, backgroundColor: paper() }}
            onContextMenu={() => menuOpen.set(true)}>
            <Terminal testID={"terminal-screen-" + id} style={css.fill}
              accessibilityLabel={t("终端会话 ", "Terminal session ") + id}
              palette={{ background: paper(), foreground: ink(), ansi: props.ansi?.(night()) }}
              cursorBlink={theme.motion !== "reduced"} cursorStyle={{ backgroundColor: ink() }}
              scrollback={2048} fontFamily={customFont() ? family : null} fontSize={font()} lineHeight={font() + (roomy() ? 11 : 6)}
              readOnly={!running() || snapshot() !== null || !visible()}
              ref={value => { ref = value; }}
              onData={({ data }) => { if (visible()) submit(data); }}
              onResize={size => {
                if (!visible() || size.cols < 2 || size.rows < 2) return;
                if (ready() && size.cols !== grid().cols && output.redraw && ref) {
                  ref.reset();
                  ref.write(output.redraw());
                }
                grid.set(size);
                if (!ready() && ref) {
                  ready.set(true);
                  if (!logToolbar && !running() && !logs) {
                    ref.write("\x1b[1mMaomi  /  " + t("本地日志", "Local log") + "  0" + id + "\x1b[0m\r\n\r\n");
                    append(6);
                    unread.set(false);
                  }
                }
                session?.resize(size);
              }} />
            {snapshot() !== null ? <View style={css.overlay(theme)}>
              <TextField testID={"terminal-query-" + id} type="search" value={query()} onChange={query.set}
                placeholder={t("搜索缓冲区，显示最后 100 条匹配", "Search buffer · last 100 matches")}
                accessibilityLabel={t("搜索历史", "Find in history")} />
              <View style={row}>
                <Text testID={"terminal-count-" + id} style={caption()}>
                  {matches().length + t(" 条匹配", " matches") + (matches().length > 100 ? t("，显示最后 100 条", ", last 100 shown") : "")}
                </Text>
              </View>
              <Scroll testID={"terminal-history-" + id} style={css.fill}>
                <View selectable><Text testID={"terminal-results-" + id} style={css.body(theme)}>
                  {shown() || t("未找到内容", "No results")}
                </Text></View>
              </Scroll>
            </View> : null}
          </View>
          {running() && snapshot() === null ? <View style={row}>
            <View style={css.commandField}>
              <Input testID={"terminal-command-" + id} value={draft()} onChange={({ value }) => draft.set(value)}
                autoCapitalize="none" autoCorrect={false} autoComplete="off" multiline
                onCompositionChange={event => { composing = event.composing; }}
                onFocus={() => editing.set(true)} onBlur={() => { composing = false; editing.set(false); }}
                style={{ ...css.input(theme), borderColor: editing() ? theme.tokens.accent : theme.tokens.border, height: 14 + typography.body.lineHeight * Math.min(3, draft().split(/\r\n?|\n/).length) }}
                placeholder={t("输入命令，按 Enter 执行", "Command · Enter to run")}
                accessibilityLabel={t("命令 ", "Command ") + id} submitBehavior="submit" onSubmit={send} />
            </View>
            <Button label={t("执行", "Run")} testID={"terminal-run-" + id} disabled={!draft()} onPress={send} />
          </View> : null}
          <View style={row}>
            <Button testID={"terminal-find-" + id} label={t("查找与复制", "Find and copy")} size="small"
              appearance="secondary" onPress={() => void inspect()} />
            {snapshot() !== null ? <Button testID={"terminal-copy-" + id} label={t("复制结果", "Copy results")} size="small"
              appearance="secondary" disabled={!shown()} onPress={() => void copy()} /> : null}
            {snapshot() !== null ? <Button testID={"terminal-resume-" + id} label={t("返回实时", "Back to live")}
              size="small" onPress={resume} /> : <Button testID={"terminal-clear-" + id} label={t("清屏", "Clear")}
              size="small" appearance="subtle" onPress={clearBuffer} />}
            <Text testID={"terminal-state-" + id} accessibilityLiveRegion="polite" style={caption()}>
              {unread() ? t("有新输出", "New output") : status() || (running() ? t("正在运行", "Running") : "2,048 " + t("行历史", "lines"))}
            </Text>
          </View>
          <Dialog testID={"terminal-confirm-" + id} open={!!approve()} destructive
            title={approve()?.action === "close" ? t("结束会话？", "End this session?") : t("确认粘贴？", "Confirm paste?")}
            description={approve()?.action === "close" ? t("当前命令也将停止。", "This also stops the current job.")
              : t("粘贴的内容可能包含会立即执行的命令。", "Pasted commands may run immediately.")}
            confirmLabel={t("继续", "Continue")} onCancel={() => approve.set(null)}
            onConfirm={() => {
              const request = approve();
              approve.set(null);
              if (request?.action === "close") close();
              if (request?.action === "paste" && session?.active) {
                session.input(request.data);
                if (request.command) draft.set("");
                ref?.focus();
              }
            }} />
        </View>
      ),
    };
  }
  const panes = [pane(0), pane(1)];
  return <View testID="terminal-studio" style={css.terminalStudio}>
    <View style={row}>
      {panes.map(item => item.tab())}
      <Button testID="terminal-split" label={split() ? t("单栏", "Single") : t("并排", "Split")}
        appearance="secondary" onPress={() => split.set(!split())} />
      <View style={css.fill} />
      <Button label={customFont() ? family : t("默认等宽", "Default mono")} testID="terminal-font" size="small"
        appearance="secondary" selected={customFont()} onPress={() => customFont.set(!customFont())} />
      <Button label={roomy() ? t("标准行距", "Normal spacing") : t("宽行距", "Wide spacing")} testID="terminal-leading"
        size="small" appearance="secondary" selected={roomy()} onPress={() => roomy.set(!roomy())} />
      <Button label="A−" size="small" disabled={font() <= 11} appearance="secondary"
        accessibilityLabel={t("减小字号", "Smaller font")} onPress={() => font.set(font() - 1)} />
      <Button label="A+" size="small" disabled={font() >= 22} appearance="secondary"
        accessibilityLabel={t("增大字号", "Larger font")} onPress={() => font.set(font() + 1)} />
      <Button testID="terminal-palette" label={night() ? t("浅色终端", "Light") : t("深色终端", "Dark")}
        size="small" appearance="secondary" onPress={() => night.set(!night())} />
    </View>
    <View style={css.terminalBody}>{panes.map(item => item.view())}</View>
    <View selectable><Text style={caption()}>{props.create
      ? t("Shell 以当前用户权限运行。仅执行信任的命令。Ctrl+C 中断，查找模式可选中复制。",
        "Local shell runs as you. Use trusted commands only. Ctrl+C interrupts. Select and copy in Find.")
      : props.logHint ?? t("只读演示不启动进程。真实终端请从仓库运行 ", "Read-only demo. For a real shell run ") + "node examples/terminal/launch.mjs"}</Text></View>
  </View>;
}
