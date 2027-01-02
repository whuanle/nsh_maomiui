import { effect, mount, setColorScheme, signal, token, type ScrollRef } from "nsh";
import { Button as Press } from "nsh/base";
import { Dialog, Scroll, Svg, Text, Tooltip, useLayoutWidth, View } from "maomi-ui";
import { TitleBar, Window } from "maomi-ui/platform";
import { canMountTerminal } from "maomi-ui-terminal";
import { dark, Icon, label, muted, ring, row, Tool } from "./Controls";
import { ConnectionEditor, Connections, QuickConnect } from "./Connections";
import { ColorDialog } from "./ColorDialog";
import { endpoint } from "./Profiles";
import { Screen } from "./Screen";
import { shell, useWorkspace, type Tab, type Workspace } from "./Workspace";
import icon from "./icon.svg";

function Tabs(p: { desk: Workspace; compact: boolean }) {
  const s = p.desk;
  const width = () => p.compact ? 124 : 160;
  let scroll: ScrollRef | undefined;
  const area = useLayoutWidth();
  effect(() => {
    const tab = s.current();
    if (tab) scroll?.scrollTo({ x: Math.max(0, (s.tabs().indexOf(tab) + 1) * width() - area.width()) });
  });
  return <View style={{ ...row, height: 43, backgroundColor: token("muted"), borderBottomWidth: 1, borderColor: token("border"), paddingRight: 8 }}>
    <View onLayout={area.onLayout} style={{ flex: 1, minWidth: 0 }}>
      <Scroll direction="horizontal" scrollRef={ref => { scroll = ref; }} style={{ height: 42 }} contentStyle={row}>
        <Each of={s.tabs()} key={tab => tab.id}>{tab =>
          <View style={{ ...row, width: width(), height: 42, borderRightWidth: 1, borderColor: token("border"),
            paddingHorizontal: 7, gap: 2, backgroundColor: token(tab().selected() ? "background" : "muted") }}>
            <If when={tab().selected()}><View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, backgroundColor: token("primary") }} /></If>
            <Press class={ring} role="tab" selected={tab().selected()} testID={"terminal-tab-" + tab().id} accessibilityLabel={tab().title}
              tooltip={<Tooltip label={tab().title} />} style={{ ...row, flex: 1, height: 40, paddingLeft: 6, gap: 8, minWidth: 0 }}
              onPress={() => s.select(tab())}>
              <Icon name={tab().profile ? "server" : "terminal"} size={16} color={tab().selected() ? token("primary") : muted()} />
              <Text style={{ fontSize: 13, flex: 1, numberOfLines: 1, color: tab().selected() ? token("foreground") : muted() }}>
                {p.compact && !tab().profile ? "本地 " + tab().id : tab().title}
              </Text>
              <If when={tab().unread() || !tab().pane.active()}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tab().unread() ? token("primary") : muted() }} />
              </If>
            </Press>
            <Tool id={"terminal-close-" + tab().id} small icon="close" title={"关闭 " + tab().title} press={() => s.end(tab(), true)} />
          </View>
        }</Each>
        <View style={{ marginHorizontal: 5 }}>
          <Tool id="terminal-add" icon="plus" title="新建本地终端" press={() => { s.add(); }} />
        </View>
      </Scroll>
    </View>
    <Tool id="terminal-colors" icon="palette" title="终端配色" text={p.compact ? undefined : "配色"} press={() => s.colorsOpen.set(true)} />
    <Tool id="terminal-split" icon="split" title={s.peer() ? "返回单栏" : "左右分屏"} active={!!s.peer()} disabled={!s.current()} press={s.split} />
    <Tool id="terminal-find" icon="find" title="查找与复制" active={s.current()?.pane.snapshot() !== undefined}
      disabled={!s.current()} press={() => s.find()} />
    <Tool id="terminal-clear" icon="clear" title="清屏" disabled={!s.current()}
      press={() => { s.current()?.pane.clear(); s.current()?.pane.focus(); }} />
  </View>;
}

function Status(p: { desk: Workspace; tab: Tab; compact: boolean }) {
  const s = p.desk;
  const tab = () => p.tab;
  const grid = () => tab().pane.grid();
  return <View style={{ ...row, gap: 10, height: 35, paddingHorizontal: 13, borderTopWidth: 1,
    borderColor: token("border"), backgroundColor: token("muted") }}>
    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: !tab().pane.active() ? muted()
      : tab().profile ? (dark() ? "#8eb7fc" : "#245bc4") : (dark() ? "#74dbad" : "#188056") }} />
    <Text testID="terminal-status" style={label()}>{tab().status()}</Text>
    <Text style={{ ...label(), flex: 1, minWidth: 0 }}>{tab().profile ? endpoint(tab().profile!) : shell}</Text>
    <If when={!!tab().profile}>
      <Tool small id="ssh-bookmark" icon="save" title="收藏当前连接" press={() => s.edit(undefined, tab().profile)} />
    </If>
    <If when={tab().pane.active()}>
      <Tool small id="terminal-break" icon="bolt" title="中断当前任务" text="Ctrl+C"
        press={() => { tab().pane.interrupt(); tab().pane.focus(); }} />
      <Tool small id="terminal-disconnect" icon="disconnect" title="断开会话" press={() => s.end(tab())} />
    </If>
    <View style={{ width: 1, height: 15, backgroundColor: token("border") }} />
    <If when={!p.compact}>
      <Text style={label()}>UTF-8</Text>
      <Icon name="grid" size={14} color={muted()} />
    </If>
    <Text testID="terminal-size" style={label()}>{grid() ? grid()!.cols + " × " + grid()!.rows : ""}</Text>
    <View style={row}>
      <Tool small id="font-less" icon="minus" title="减小字号" disabled={s.font() <= 10} press={() => s.font.set(s.font() - 1)} />
      <Text style={label()}>{s.font() + " pt"}</Text>
      <Tool small id="font-more" icon="plus" title="增大字号" disabled={s.font() >= 26} press={() => s.font.set(s.font() + 1)} />
    </View>
    <Tool small id="terminal-theme" icon={dark() ? "sun" : "moon"} title={dark() ? "切换浅色" : "切换深色"}
      press={() => setColorScheme(dark() ? "light" : "dark")} />
  </View>;
}

function Desktop() {
  const s = useWorkspace();
  const layout = useLayoutWidth();
  const compact = () => layout.width() < 850;
  const collapsed = signal(false);
  const drawer = signal(false);
  const show = () => compact() ? drawer() : !collapsed();
  const hide = () => { if (compact()) drawer.set(false); };
  function toggle() {
    if (compact()) drawer.update(v => !v);
    else collapsed.update(v => !v);
  }
  return <View style={{ flex: 1, backgroundColor: token("background") }} onLayout={layout.onLayout}>
    <TitleBar style={{ height: 52, backgroundColor: token("card"), borderBottomWidth: 1, borderColor: token("border") }}>
      <View style={{ ...row, flex: 1, paddingHorizontal: 13, gap: 10 }}>
        <Tool id="terminal-sidebar" title="会话管理器" icon="side" press={toggle} />
        <If when={!compact()}>
          <Svg src={icon} alt="" style={{ width: 25, height: 25 }} />
          <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>Maomi Terminal</Text>
          <View style={{ flex: 0.35 }} />
        </If>
        <QuickConnect desk={s} compact={compact()} />
        <If when={!compact()}><View style={{ flex: 0.35 }} /></If>
        <Tool id="new-local" icon="terminal" text={compact() ? "本地" : "本地终端"} title="新建本地终端" press={() => { hide(); s.add(); }} />
        <Tool id="new-ssh" icon="plus" primary text="新建 SSH" title="新建 SSH 会话" press={() => s.edit()} />
      </View>
    </TitleBar>
    <If when={s.message()}>
      <View style={{ ...row, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: token("card") }}>
        <Text role="alert" testID="connect-error" style={{ flex: 1, color: token("destructive"), fontSize: 13 }}>{s.message()}</Text>
        <Tool small icon="close" title="关闭提示" id="connect-dismiss" press={() => s.message.set("")} />
      </View>
    </If>
    <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
      <If when={show()}>
        <View style={{ width: compact() ? 202 : 224 }}>
          <Connections desk={s} hide={hide} />
        </View>
      </If>
      <View style={{ flexDirection: "column", flex: 1, minWidth: 0 }}>
        <Tabs desk={s} compact={compact()} />
        <View style={{ flex: 1, flexDirection: "row", minHeight: 0, gap: 1, backgroundColor: token("border") }}>
          <Each of={s.tabs()} key={tab => tab.id}>{tab => <Screen desk={s} tab={tab()} />}</Each>
          <If when={!s.tabs().length}>
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 18, backgroundColor: token("background") }}>
              <Svg src={icon} alt="" style={{ width: 52, height: 52 }} />
              <Text style={{ color: token("foreground"), fontWeight: "600", fontSize: 18 }}>Maomi Terminal</Text>
              <View style={{ ...row, gap: 10 }}>
                <Tool id="empty-local" icon="local" title="本地终端" text="本地终端" press={() => { s.add(); }} />
                <Tool id="empty-ssh" icon="server" title="新建 SSH" text="新建 SSH" primary press={() => s.edit()} />
              </View>
            </View>
          </If>
        </View>
      </View>
    </View>
    <If when={s.current()}>{tab => <Status desk={s} tab={tab()} compact={compact()} />}</If>
    <If when={s.colorsOpen()}><ColorDialog desk={s} /></If>
    <If when={s.editor()}>{editor =>
      <ConnectionEditor desk={s} initial={editor().value} editing={!!editor().original} />
    }</If>
    <Dialog testID="terminal-confirm" open={!!s.prompt()} animation="none" destructive title={s.prompt()?.title}
      description={s.prompt()?.description} confirmLabel="继续" cancelLabel="取消" onCancel={() => s.prompt.set(undefined)}
      onConfirm={() => { const action = s.prompt(); s.prompt.set(undefined); action?.confirm(); }} />
  </View>;
}

mount(() => <Window id="main" title="Maomi Terminal" restoreBounds titleBar={{ style: "hidden", height: 52, controls: "system" }}
  defaultSize={{ width: 1180, height: 762 }} minSize={{ width: 640, height: 510 }}>
  {canMountTerminal() ? <Desktop /> : <Text>请使用支持终端的桌面宿主。</Text>}
</Window>);
