import { Clipboard, cleanup, computed, effect, signal, token } from "nsh";
import { Input } from "nsh/base";
import { Scroll, Text, View } from "maomi-ui";
import { Terminal } from "maomi-ui-terminal";
import { Icon, label, muted, row, Tool } from "./Controls";
import { endpoint } from "./Profiles";
import { type Tab, type Workspace } from "./Workspace";

type Props = { desk: Workspace; tab: Tab };

function History(p: Props) {
  const tab = p.tab;
  const pane = tab.pane;
  const query = signal("");
  const feedback = signal("");
  const previous = signal(false);
  const matches = computed(() => {
    const term = query().trim().toLowerCase();
    const text = previous() ? pane.checkpoint() : pane.snapshot();
    return (text ?? "").split("\n").filter(line => !!line && line.toLowerCase().includes(term));
  });
  const shown = () => matches().slice(-100).join("\n");
  async function copy() {
    try {
      const result = await Clipboard.writeText(shown());
      feedback.set(result === "written" ? "已复制" : result === "requested" ? "已请求复制" : "无法复制");
    } catch { feedback.set("无法复制"); }
  }
  return <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, gap: 9,
    padding: 12, backgroundColor: token("background") }}>
    <View style={{ ...row, gap: 6 }}>
      <View style={{ ...row, gap: 7, flex: 1, minWidth: 0, paddingHorizontal: 9, borderRadius: 6, backgroundColor: token("muted") }}>
        <Icon name="find" size={15} color={muted()} />
        <Input testID={"terminal-query-" + tab.id} accessibilityLabel="查找历史" placeholder="查找终端历史" value={query()}
          autoCorrect={false} autoCapitalize="none" autoComplete="off" autoFocus onChange={e => { query.set(e.value); feedback.set(""); }}
          style={{ flex: 1, height: 32, color: token("foreground"), placeholderColor: muted(), fontSize: 13 }} />
      </View>
      <Tool id={"terminal-copy-" + tab.id} icon="copy" title="复制结果" disabled={!shown()} press={() => void copy()} />
      <Tool id={"terminal-resume-" + tab.id} icon="close" title="返回实时" press={() => p.desk.find(tab)} />
    </View>
    <View style={{ ...row, gap: 8 }}>
      <If when={pane.checkpoint()}>
        <Tool id={"terminal-previous-" + tab.id} icon="copy" title="切换到缩窄前的屏幕快照" text="缩窄前" small
          active={previous()} press={() => { previous.update(v => !v); feedback.set(""); }} />
      </If>
      <Text testID={"terminal-count-" + tab.id} style={{ ...label(), flex: 1 }}>{matches().length + " 条匹配" +
        (matches().length > 100 ? "，显示最后 100 条" : "") + (pane.changed() ? "   ·   有新输出" : "") + "   " + feedback()}</Text>
    </View>
    <Scroll style={{ flex: 1 }}>
      <View selectable><Text testID={"terminal-results-" + tab.id} style={{ fontSize: 13, lineHeight: 21, color: token("foreground") }}>
        {shown() || "未找到内容"}
      </Text></View>
    </Scroll>
  </View>;
}

function CommandBar(p: Props) {
  const tab = p.tab;
  const editing = signal(false);
  let composing = false;
  function send() {
    if (!composing) p.desk.submit(tab, tab.draft(), true);
  }
  return <View style={{ ...row, gap: 7, paddingHorizontal: 10, paddingVertical: 8,
    borderTopWidth: 1, borderColor: token("border"), backgroundColor: token("card") }}>
    <If when={tab.commands()} else={<>
      <Icon name="key" color={muted()} />
      <Text testID={"ssh-instruction-" + tab.id} style={{ fontSize: 12, lineHeight: 17, color: muted(), flex: 1 }}>
        {tab.ssh?.phase() === "fingerprint" ? "请向管理员核对主机指纹，匹配后在终端输入 yes。" :
          tab.ssh?.phase() === "connecting" && tab.ssh.local ? "如系统询问，请允许访问本地网络。" : "请直接在终端输入口令"}
      </Text>
      <Tool id={"commands-open-" + tab.id} icon="terminal" title="显示命令栏" text="命令栏" press={() => tab.commands.set(true)} />
    </>}>
      <View style={{ ...row, gap: 9, flex: 1, minWidth: 0, borderRadius: 6, backgroundColor: token("background"),
        borderWidth: 1, borderColor: token(editing() ? "ring" : "border"), paddingLeft: 11, paddingRight: 4 }}>
        <Icon name="terminal" size={16} color={token("primary")} />
        <Input testID={"terminal-command-" + tab.id} accessibilityLabel={"命令 " + tab.id} value={tab.draft()}
          placeholder={tab.profile ? "仅输入命令，请勿填写密码" : "输入命令，按 Enter 发送"} autoComplete="off" autoCapitalize="none"
          multiline autoCorrect={false} submitBehavior="submit" onSubmit={send} onChange={e => tab.draft.set(e.value)}
          onCompositionChange={e => { composing = e.composing; }} onFocus={() => editing.set(true)}
          onBlur={() => { composing = false; editing.set(false); }}
          style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: 19, paddingVertical: 7,
            color: token("foreground"), placeholderColor: muted(), height: 14 + 19 * Math.min(3, tab.draft().split(/\r\n?|\n/).length) }} />
        <If when={!!tab.profile}>
          <Tool small id={"commands-hide-" + tab.id} icon="close" title="收起命令栏" press={() => { tab.commands.set(false); tab.pane.focus(); }} />
        </If>
      </View>
      <Tool id={"terminal-run-" + tab.id} title="发送命令" text={p.desk.peer() ? undefined : "发送"} icon="enter"
        active={!!tab.draft()} disabled={!tab.draft()} press={send} />
    </If>
  </View>;
}

export function Screen(p: Props) {
  const s = p.desk;
  const tab = p.tab;
  const pane = tab.pane;
  const history = () => pane.snapshot() !== undefined;
  const visible = () => s.visible(tab);
  const detail = () => pane.error() || pane.result()?.error;
  const pending = () => !!tab.ssh?.pending();
  effect(() => {
    if (!pending()) return;
    if (!tab.selected() || s.modal() || history()) {
      tab.ssh?.pending.set(false);
      return;
    }
    const timer = setTimeout(() => tab.start(), 5000);
    cleanup(() => clearTimeout(timer));
  });
  let width = 0;
  let font = s.font();
  // One capture per pending layout, even while the user drags the window.
  let captured: ReturnType<typeof pane.grid>;
  function beforeShrink() {
    if (!visible() || !pane.grid() || captured === pane.grid()) return;
    captured = pane.grid();
    void pane.preserve();
  }
  effect(() => {
    const next = s.font();
    if (next > font) beforeShrink();
    font = next;
  });
  // Activating a visible split by clicking its command field must leave the
  // caret in that field. Focus the grid only as it becomes interactive.
  let interactive = false;
  effect(() => {
    const ready = visible() && pane.phase() === "running" && !history() && !s.modal();
    if (ready && !interactive && tab.selected()) pane.focus();
    interactive = ready;
  });
  return <View style={{ flexDirection: "column", flex: 1, minWidth: 0, display: visible() ? "flex" : "none",
    borderTopWidth: s.peer() ? 2 : 0, borderColor: token(tab.selected() ? "primary" : "border"), backgroundColor: token("background") }}
    onFocusIn={() => { if (visible()) s.select(tab, false); }}>
    <If when={s.peer()}>
      <View style={{ ...row, paddingHorizontal: 10, gap: 7, height: 32, backgroundColor: token("card") }}>
        <Icon name={tab.profile ? "server" : "terminal"} size={15} color={token(tab.selected() ? "primary" : "muted-foreground")} />
        <Text style={{ ...label(), flex: 1 }}>{tab.profile ? endpoint(tab.profile) : tab.title}</Text>
        <Text style={label()}>{pane.grid()?.cols + " × " + pane.grid()?.rows}</Text>
        <Tool small icon="find" title="查找与复制" id={"terminal-find-" + tab.id} press={() => { s.select(tab); s.find(tab); }} />
      </View>
    </If>
    <View style={{ flex: 1, minHeight: 0, paddingHorizontal: 14, paddingVertical: 11, overflow: "hidden" }}
      onLayout={e => {
        const next = e.bounds.size.width;
        if (!visible() || next < 1) return;
        if (next < width) beforeShrink();
        width = next;
      }}>
      <Terminal testID={"terminal-screen-" + tab.id} accessibilityLabel={tab.title} style={{ flex: 1 }}
        ref={pane.bind} onResize={size => { if (visible()) pane.resize(size); }}
        readOnly={!visible() || pane.phase() !== "running" || history()}
        palette={s.palette()}
        cursorStyle={{ backgroundColor: token("primary") }} cursorBlink
        fontSize={s.font()} lineHeight={s.font() + 6} scrollback={5000}
        onData={e => s.submit(tab, e.data)} />
      <If when={history()}><History desk={s} tab={tab} /></If>
    </View>
    <If when={detail()}>
      <View selectable style={{ padding: 11 }}><Text style={{ color: token("destructive"), fontSize: 13 }}>{detail()}</Text></View>
    </If>
    <If when={pane.paused() && !history()}>
      <View style={{ ...row, gap: 8, paddingHorizontal: 10, minHeight: tab.commands() ? 52 : 49,
        borderTopWidth: 1, borderColor: token("border"), backgroundColor: token("card") }}>
        <Icon name="bolt" color={token("primary")} />
        <Text role="alert" style={{ flex: 1, fontSize: 13, lineHeight: 18, color: token("foreground") }}>
          中断后仍有大量输出，已暂停读取。可以再次按 Ctrl+C。
        </Text>
        <Tool id={"terminal-continue-" + tab.id} title="恢复输出" text="恢复输出" icon="restart"
          press={() => { pane.resumeOutput(); pane.focus(); }} />
      </View>
    </If>
    <If when={!pane.active()}>
      <View style={{ ...row, gap: 8, padding: 10, backgroundColor: token("card") }}>
        <Text testID={"terminal-exit-" + tab.id} style={{ flex: 1, lineHeight: 18,
          color: token(tab.ssh?.hint() && !pending() ? "destructive" : "foreground"), fontSize: 13 }}>
          {pending() ? "如系统询问，请允许访问本地网络。5 秒后自动重连一次。" : tab.ssh?.hint() || tab.status()}
        </Text>
        <If when={pending()}>
          <Tool id={"ssh-cancel-retry-" + tab.id} title="取消自动重连" icon="close" press={() => tab.ssh?.pending.set(false)} />
        </If>
        <If when={!!tab.profile}>
          <Tool id={"terminal-adjust-" + tab.id} title="修改连接参数" icon="edit" press={() => s.edit(undefined, tab.profile)} />
        </If>
        <Tool id={"terminal-start-" + tab.id} icon="restart" text={pending() ? "立即重连" : tab.profile ? "重连" : "重新启动"} title="重新启动会话"
          primary press={() => { s.select(tab); tab.start(); }} />
      </View>
    </If>
    <If when={pane.active() && !history() && !pane.paused()}><CommandBar desk={s} tab={tab} /></If>
  </View>;
}
