import { cleanup, colorScheme, computed, keymap, setColorScheme, signal, token, windowSize } from "nsh";
import { Button, Text, TextField, View } from "maomi-ui";
import { canMount, FloatingHandle, FloatingWindow } from "maomi-ui/platform";
import { ConversationList } from "maomi-ui-chat";
import { createPopupLayer } from "./ComposerPopup";
import { Conversation } from "./Conversation";
import { Icon, Logo, ToolButton } from "./Icons";
import { Inspector } from "./Inspector";
import { Connections } from "./ModelSettings";
import { shortLabel, type Service } from "./services";
import { createWorkspace } from "./workspace";
import type { Range } from "./dashboard";

export function Desktop(p: { services: Service[] }) {
  const workspace = createWorkspace();
  const popups = createPopupLayer();
  const room = workspace.current;
  const remote = () => workspace.remotes.items().find(service => !service.needsKey || service.key);
  const small = () => windowSize().width < 800;
  const narrow = () => windowSize().width < 880;
  const collapsed = signal(false);
  const navigation = signal(false);
  const board = signal(false);
  const range = signal<Range>("12h");
  const models = signal(false);
  const detached = signal(false);
  const expanded = signal(false);
  const query = signal("");
  const search = signal(false);
  const rail = () => small() ? navigation() : !collapsed() && (!board() || windowSize().width >= 1090);
  const canFloat = canMount("Window");
  const entries = computed(() => {
    const term = query().trim().toLowerCase();
    return workspace.rooms().filter(r => !term || r.title().toLowerCase().includes(term) ||
      r.view.rows().some(row => row.task().prompt.toLowerCase().includes(term))).map(r => ({
        id: r.id, title: r.title().length > 13 ? r.title().slice(0, 13) + "…" : r.title(),
        hint: shortLabel(r.service) + (r.archived() ? "  ·  只读" : r.view.busy() ? "  ·  " + r.status() : r.view.draft() ? "  ·  草稿" : ""),
      }));
  }, { equals: (a, b) => a.length === b.length && a.every((item, i) =>
    item.id === b[i].id && item.title === b[i].title && item.hint === b[i].hint) });
  function dock() {
    detached.set(false);
    expanded.set(false);
  }
  function resume() {
    dock();
    models.set(false);
    navigation.set(false);
    if (narrow()) board.set(false);
  }
  function select(id: string) {
    workspace.select(id);
    resume();
  }
  function add() {
    workspace.create();
    search.set(false);
    query.set("");
    resume();
  }
  function toggleRail() {
    if (small()) navigation.update(v => !v);
    else if (board() && windowSize().width < 1090) {
      board.set(false);
      collapsed.set(false);
    } else collapsed.update(v => !v);
  }
  function find() {
    if (!rail()) toggleRail();
    search.update(v => !v);
    query.set("");
  }
  function inspect(key?: Range) {
    dock();
    range.set(key ?? workspace.board.trend() ?? "12h");
    board.set(true);
    navigation.set(false);
    models.set(false);
  }
  function showModels() {
    dock();
    models.update(v => !v);
    navigation.set(false);
    board.set(false);
  }
  function selectDevice() {
    workspace.change(p.services[0]);
    resume();
  }
  function ask(text: string) {
    if (room().archived() || room().view.busy() || room().view.editing() || room().view.composer().files().length) return;
    if (narrow()) board.set(false);
    models.set(false);
    room().agent.set(true);
    room().view.send(text);
  }
  cleanup(keymap.bind({ "mod+n": add, "mod+k": find }, { when: "always" }));
  return (
    <View class="flex-1 flex-row bg-card" onTouchStart={popups.dismiss}>
      {rail() ? (
        <View class="bg-background border-r border-border px-3 pb-3 gap-2" style={small() ? { flex: 1 } : { width: 238 }}>
          <View class="flex-row items-center gap-2 px-2" style={{ height: 65 }}>
            <Logo size={30} />
            <Text color="default" class="font-semibold flex-1" style={{ fontSize: 17 }}>Maomi Chat</Text>
            <ToolButton id="hide-sidebar" icon="sidebar" label="收起侧栏" press={toggleRail} />
          </View>
          <Button testID="new-chat" appearance="secondary" label="新对话" class="rounded-xl justify-start h-10"
            iconStart={<Icon name="new" />} onPress={add} />
          <Button appearance="subtle" label="搜索对话" class="rounded-xl justify-start"
            iconStart={<Icon name="search" />} testID="search" onPress={find} />
          {search() ? <TextField type="search" autoFocus testID="filter" size="small" value={query()} onChange={query.set}
            placeholder="搜索提问内容" /> : null}
          <Button appearance="subtle" label="API 服务监控" testID="open-board" class="rounded-xl justify-start"
            iconStart={<Icon name="chart" />} onPress={() => inspect()} />
          <Text variant="caption" class="text-muted-foreground px-3 pt-5 pb-1">最近对话</Text>
          {entries().length ? (
            <ConversationList items={entries()} itemClass="justify-start rounded-xl"
              selectedKey={room().id} onSelectedKeyChange={select} />
          ) : <Text variant="body" class="px-3 text-muted-foreground flex-1">没有匹配的对话</Text>}
          <View class="gap-2 pt-3 border-t border-border">
            <View role="button" testID="connection" accessibilityLabel="模型连接" focusable
              class="rounded-xl p-2 flex-row items-center gap-3" onPress={showModels}
              hoverStyle={{ backgroundColor: token("accent") }} style={{ cursor: "pointer" }}>
              <View class="items-center justify-center rounded-full bg-accent" style={{ width: 34, height: 34 }}>
                <Icon name="plug" color={token("primary")} />
              </View>
              <View class="gap-1 flex-1">
                <Text color="default" variant="body" class="font-semibold">模型连接</Text>
                <Text variant="caption" class="text-muted-foreground">{shortLabel(room().service)}</Text>
              </View>
              <Icon name="down" size={16} color={token("muted-foreground")} />
            </View>
          </View>
        </View>
      ) : null}
      <View class="flex-1 flex-row" style={small() && rail() ? { display: "none" } : {}}>
          <View class="flex-1" style={narrow() && board() ? { display: "none" } : {}}>
            <View class="flex-row items-center gap-1 px-4" style={{ height: 60 }}>
              {!rail() ? <ToolButton id="show-sidebar" icon="sidebar" label="打开侧栏" press={toggleRail} /> : null}
              <Text variant="subtitle" testID="title" color="default" class="flex-1 font-semibold px-2"
                style={{ numberOfLines: 1 }}>{models() ? "模型连接" : room().title()}</Text>
              {!models() && room().service.kind === "offline" && !small() && remote() ? (
                <Button label={"使用 " + shortLabel(remote()!)} testID="enable-remote"
                  appearance="subtle" size="small" color="primary"
                  iconStart={<Icon name="plug" size={16} color={token("primary")} />}
                  onPress={() => { workspace.change(remote()!); resume(); }} />
              ) : null}
              {!models() && room().service.kind === "offline" && !small() && (!remote() || p.services.length > 0) ? (
                <Button label={p.services[0]?.kind === "apple" ? "启用本机模型" : "连接模型"} testID="enable"
                  appearance="subtle" size="small" color="primary"
                  iconStart={<Icon name="plug" size={16} color={token("primary")} />}
                  onPress={() => p.services[0]?.kind === "apple" ? selectDevice() : showModels()} />
              ) : null}
              <ToolButton id="theme" label="切换明暗主题" icon={colorScheme() === "dark" ? "sun" : "moon"}
                press={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
              {models() ? <ToolButton id="close-models" label="关闭" icon="close" press={showModels} /> : (
              <View class="flex-row items-center gap-1">
              {canFloat ? <ToolButton id="float" label="悬浮对话" icon="float" active={detached()}
                press={() => detached() ? dock() : detached.set(true)} /> : null}
              <ToolButton id="board" label="仪表盘与附件" icon="chart" active={board()}
                press={() => board() ? board.set(false) : inspect()} />
              </View>)}
            </View>
            {models() ? <Connections services={p.services} workspace={workspace} close={resume} /> : detached() ? (
              <View class="flex-1 items-center justify-center gap-3">
                <Logo size={46} />
                <Text variant="subtitle" color="default">{"悬浮对话 · " + room().status()}</Text>
                <Button label="移回主窗" testID="restore" onPress={dock} />
              </View>
            ) : <Conversation popups={popups} workspace={workspace} services={p.services} inspect={inspect} ask={ask} showModels={showModels} />}
          </View>
          {board() ? <Inspector room={room()} board={workspace.board} range={range()} setRange={range.set}
            close={() => board.set(false)} ask={ask} narrow={narrow()} /> : null}
      </View>
      {canFloat ? (
        <FloatingWindow id="chat-float" title="Maomi Chat" snap open={detached()} expanded={expanded()}
          defaultSize={{ width: 96, height: 70 }} panelSize={{ width: 464, height: 692 }}
          onOpenChange={event => { if (!event.open) dock(); }}
          panel={
            <View class="flex-1 rounded-2xl bg-card border border-border" onTouchStart={popups.dismiss}>
              <View class="flex-row items-center gap-2 px-4 py-3">
                <Text variant="subtitle" color="default" class="flex-1" style={{ numberOfLines: 1 }}>{room().title()}</Text>
                <Button label="收起" testID="fold" appearance="secondary" size="small" onPress={() => expanded.set(false)} />
                <Button label="移回主窗" testID="dock" appearance="subtle" size="small" onPress={dock} />
              </View>
              <Conversation floating popups={popups} workspace={workspace} services={p.services} inspect={inspect} ask={ask} showModels={showModels} />
            </View>
          }>
          <FloatingHandle label="展开对话" testID="bubble" onPress={() => expanded.set(true)}
            style={{ flex: 1, borderRadius: 22, backgroundColor: token("primary"), alignItems: "center", justifyContent: "center" }}>
            <Text variant="subtitle" class="text-primary-foreground font-semibold">Maomi</Text>
            <Text variant="caption" class="text-primary-foreground">{room().status()}</Text>
          </FloatingHandle>
        </FloatingWindow>
      ) : null}
    </View>
  );
}
