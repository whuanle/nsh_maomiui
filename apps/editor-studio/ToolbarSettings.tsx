import { computed, Scroll, signal, Text, token, View } from "nsh";
import { AlertDialog } from "nsh/base";
import { Button, Sheet, Switch, type CommandAction, type StateStorage } from "maomi-ui";
import { resolveEditorToolbarItems, useEditorToolbarLayout } from "maomi-ui-editor";
import { SymbolIcon, Tool, type ToolbarLayout, type Glyph } from "./Tools";

type Panel = {
  title: string;
  local: boolean;
  defaults: readonly CommandAction[];
  extra: readonly CommandAction[];
  state: ReturnType<typeof useEditorToolbarLayout>;
};

export function useToolbarSettings(storage?: StateStorage) {
  const panel = signal<Panel | null>(null);
  function layoutFor(key: string, title: string) {
    const state = useEditorToolbarLayout(key, { storage, debounce: 120 });
    const layout: ToolbarLayout = {
      value: state.value,
      configure(defaults, extra) { panel.set({ title, local: !storage, defaults, extra, state }); },
    };
    return { state, layout };
  }
  const note = layoutFor("maomi.editor.toolbar.note", "图文笔记");
  const source = layoutFor("maomi.editor.toolbar.source", "源码编辑");
  const states = [note.state, source.state];
  async function beforeExit() {
    if (!states.some(state => state.dirty())) return true;
    await Promise.all(states.map(state => state.flush()));
    if (!states.some(state => state.dirty())) return true;
    const { action } = await AlertDialog.show({
      title: "工具栏设置未保存", description: "退出后会丢失本次未保存的工具栏设置。可以取消退出，在工具栏设置中重试。",
      closeOnEscape: true, actions: [
        { id: "cancel", label: "取消退出", role: "cancel" },
        { id: "discard", label: "放弃设置并退出", role: "destructive" },
      ],
    });
    return action === "discard";
  }
  const failedSave = () => states.find(state => state.dirty() && state.error());
  return { panel, note: note.layout, source: source.layout, beforeExit, failedSave };
}

const row = { flexDirection: "row", alignItems: "center", gap: 6 } as const;
const small = () => ({ fontSize: 12, lineHeight: 18, color: token("muted-foreground") });
const label = () => ({ flex: 1, fontSize: 14, color: token("foreground") });

function Choices(props: { panel: Panel; close: () => void }) {
  const { title, local, defaults, extra, state } = props.panel;
  function status() {
    if (!state.ready()) return "正在读取设置";
    if (state.error()) return state.dirty() ? "设置保存失败" : "设置读取失败";
    if (state.dirty()) return "正在保存";
    if (state.value().order || state.value().showLabels) return local ? "已保存到本机" : "设置已保存";
    return local ? "自动保存到本机" : "自动保存设置";
  }
  const all = [...defaults, ...extra];
  const initial = defaults.map(item => item.id);
  const visible = computed(() => resolveEditorToolbarItems(defaults, state.value(), extra)
    .filter((item): item is CommandAction => typeof item !== "string"));
  const order = computed(() => visible().map(item => item.id));
  const available = computed(() => all.filter(item => !order().includes(item.id)));
  function update(ids: string[]) {
    const ordered = ids.length === initial.length && ids.every((id, i) => id === initial[i]);
    state.update(value => ({ ...value, order: ordered ? undefined : ids }));
  }
  function move(index: number, delta: number) {
    const ids = [...order()];
    const to = index + delta;
    if (to < 0 || to >= ids.length) return;
    [ids[index], ids[to]] = [ids[to], ids[index]];
    update(ids);
  }
  return <View style={{ flex: 1, width: 310, gap: 12, paddingTop: 8 }}>
    <View style={row}>
      <Text testID="toolbar-status" accessibilityLiveRegion="polite"
        style={{ ...small(), flex: 1, color: token(state.error() ? "destructive" : "muted-foreground") }}>
        {title + " · " + status()}
      </Text>
      <If when={!!state.error()}>
        <Button testID="toolbar-retry" size="small" label="重试" appearance="secondary"
          onPress={() => void (state.dirty() ? state.flush() : state.reload())} />
      </If>
    </View>
    <View style={{ ...row, paddingVertical: 6 }}>
      <Text style={label()}>在图标旁显示文字</Text>
      <Switch testID="toolbar-labels" accessibilityLabel="显示按钮文字" checked={!!state.value().showLabels}
        onChange={showLabels => state.update(value => ({ ...value, showLabels }))} />
    </View>
    <Scroll style={{ flex: 1 }} contentStyle={{ gap: 4, paddingRight: 6 }}>
      <Text style={small()}>{"已显示  " + visible().length}</Text>
      <Each of={visible()}>{(item, index) =>
        <View style={{ ...row, minHeight: 34 }}>
          <SymbolIcon name={item().id as Glyph} color={token("muted-foreground")} />
          <Text style={label()}>{item().label()}</Text>
          <Tool icon="up" label={"上移" + item().label()} testID={"toolbar-up-" + item().id}
            disabled={index() === 0} action={() => move(index(), -1)} />
          <Tool icon="down" label={"下移" + item().label()} testID={"toolbar-down-" + item().id}
            disabled={index() === visible().length - 1} action={() => move(index(), 1)} />
          <Tool icon="close" label={"隐藏" + item().label()} testID={"toolbar-hide-" + item().id}
            action={() => update(order().filter(id => id !== item().id))} />
        </View>
      }</Each>
      <If when={available().length > 0}>
        <View style={{ paddingTop: 10, borderTopWidth: 1, borderColor: token("border"), marginTop: 6 }}>
          <Text style={small()}>可添加</Text>
        </View>
        <Each of={available()}>{item =>
          <View style={{ ...row, minHeight: 34 }}>
            <SymbolIcon name={item().id as Glyph} color={token("muted-foreground")} />
            <Text style={label()}>{item().label()}</Text>
            <Tool icon="new" label={"添加" + item().label()} testID={"toolbar-add-" + item().id}
              action={() => update([...order(), item().id])} />
          </View>
        }</Each>
      </If>
    </Scroll>
    <View style={{ ...row, borderTopWidth: 1, borderColor: token("border"), paddingTop: 14 }}>
      <Button testID="toolbar-reset" label="恢复默认" appearance="subtle" onPress={() => void state.reset()} />
      <View style={{ flex: 1 }} />
      <Button testID="toolbar-done" label="完成" onPress={props.close} />
    </View>
  </View>;
}

export function ToolbarSettings(props: { settings: ReturnType<typeof useToolbarSettings> }) {
  const { panel } = props.settings;
  const close = () => {
    void panel()?.state.flush();
    panel.set(null);
  };
  return <Sheet testID="toolbar-settings" title="自定义工具栏" side="right" open={!!panel()}
    onOpenChange={open => { if (!open) close(); }}>
    <If when={!!panel()}><Choices panel={panel()!} close={close} /></If>
  </Sheet>;
}
