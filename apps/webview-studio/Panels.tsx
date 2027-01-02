import { Clipboard, computed, signal, token, type JSX } from "nsh";
import { Button as Press } from "nsh/base";
import { Button, Checkbox, Scroll, Text, TextField, View } from "maomi-ui";
import type { BrowserController } from "maomi-ui-webview/browser";
import type { Bookmark, useLibrary } from "./Library";
import { Icon, type Glyph, ring, row, SiteIcon, Tool } from "./Icons";

const muted = () => ({ fontSize: 12, color: token("muted-foreground") });
export const panelTitle = () => ({ fontSize: 14, fontWeight: "600", color: token("foreground") } as const);
const matches = (text: string, query: string) => text.toLowerCase().includes(query.trim().toLowerCase());

export function Panel(p: { title: string; close: () => void; wide: boolean; children?: JSX.Element }) {
  return <View testID="browser-panel" style={{ width: p.wide ? "100%" : 320, backgroundColor: token("card"),
    borderLeftWidth: 1, borderColor: token("border") }}>
    <View style={{ ...row, paddingHorizontal: 16, paddingVertical: 12 }}>
      <Text style={{ ...panelTitle(), flex: 1, fontSize: 17 }}>{p.title}</Text>
      <Tool id="browser-dismiss" icon="close" label="关闭面板" press={p.close} small />
    </View>
    {p.children}
  </View>;
}

export function Action(p: { id: string; icon: Glyph; label: string; press: () => void; hint?: string; disabled?: boolean }) {
  return <Press testID={p.id} class={ring} accessibilityLabel={p.label} disabled={p.disabled} onPress={p.press}
    style={{ ...row, height: 39, gap: 12, paddingHorizontal: 12, borderRadius: 3, opacity: p.disabled ? 0.4 : 1 }}
    hoverStyle={{ backgroundColor: token("secondary") }}>
    <Icon name={p.icon} size={17} />
    <Text style={{ flex: 1, fontSize: 14, color: token("foreground") }}>{p.label}</Text>
    <Text style={muted()}>{p.hint}</Text>
  </Press>;
}

function Link(p: { link: Bookmark; testID: string; open: (url: string) => void; detail?: string }) {
  return <Press testID={p.testID} accessibilityLabel={p.link.title + " " + p.link.url} onPress={() => p.open(p.link.url)}
    class={ring} style={{ ...row, flex: 1, minWidth: 0, gap: 12, paddingHorizontal: 9, height: 53, borderRadius: 7 }}
    hoverStyle={{ backgroundColor: token("secondary") }}>
    <SiteIcon url={p.link.url} size={20} />
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={{ fontSize: 14, fontWeight: "500", color: token("foreground"), numberOfLines: 1 }}>{p.link.title}</Text>
      <Text style={{ ...muted(), numberOfLines: 1 }}>{p.link.url}</Text>
    </View>
    <If when={p.detail}><Text style={muted()}>{p.detail}</Text></If>
  </Press>;
}

export function HistoryPanel(p: { browser: BrowserController; open: (url: string) => void; reopen: () => void }) {
  const query = signal("");
  const visits = computed(() => p.browser.history().filter(item => matches(item.title + " " + item.url, query())));
  function time(ms: number) {
    const date = new Date(ms);
    return [date.getHours(), date.getMinutes()].map(n => String(n).padStart(2, "0")).join(":");
  }
  return <View style={{ flex: 1, gap: 9, paddingHorizontal: 14 }}>
    <TextField testID="browser-history-query" type="search" accessibilityLabel="搜索历史记录"
      placeholder="搜索历史记录" value={query()} onChange={query.set} />
    <Action id="browser-reopen" icon="reopen" label="重新打开关闭的网页" press={p.reopen} disabled={!p.browser.canReopen()} />
    <View style={{ ...row, justifyContent: "space-between" }}>
      <Text style={muted()}>本次浏览</Text>
      <Button testID="browser-clear" size="small" appearance="subtle" label="清除记录"
        disabled={!p.browser.history().length && !p.browser.canReopen()} onPress={p.browser.clearHistory} />
    </View>
    <Scroll style={{ flex: 1 }}>
      <If when={!visits().length}>
        <Text style={{ ...muted(), paddingVertical: 12 }}>{query() ? "没有匹配的网页" : "本次会话还没有访问过网页"}</Text>
      </If>
      <Each of={visits()}>{(item, index) =>
        <View style={row}>
          <Link link={item()} testID={"browser-visit-" + index()} open={p.open} detail={time(item().time)} />
        </View>
      }</Each>
    </Scroll>
    <Text style={{ ...muted(), paddingBottom: 16 }}>仅保留最近 100 个网址，退出后清除。</Text>
  </View>;
}

export function LibraryPanel(p: {
  library: ReturnType<typeof useLibrary>; current?: Bookmark; form: "add" | "shortcut" | "list";
  setForm: (form: "add" | "list") => void; open: (url: string) => void; notes: () => void;
}) {
  const library = p.library;
  const { store, editable } = library;
  const query = signal("");
  const message = signal("");
  const links = computed(() => store.value().links.filter(link => matches(link.title + " " + link.url, query())));
  const notes = computed(() => store.value().notes.filter(note => matches(note, query())));
  async function copy(text: string) {
    try {
      const result = await Clipboard.writeText(text);
      message.set(result === "written" ? "已复制" : result === "requested" ? "已请求复制" : "复制失败");
    } catch { message.set("复制失败"); }
  }
  function form() {
    const current = p.form === "shortcut" ? undefined : p.current;
    const url = signal(current?.url ?? "");
    const title = signal(current?.title.slice(0, 80) ?? "");
    const shortcut = signal(p.form === "shortcut" || !!current?.shortcut);
    const error = signal("");
    function save() {
      const issue = library.add(title(), url(), shortcut());
      if (issue) { error.set(issue); return; }
      query.set("");
      p.setForm("list");
      message.set("已收藏");
    }
    return <View style={{ padding: 12, borderRadius: 4, gap: 9, backgroundColor: token("muted") }}>
      <TextField testID="browser-url" type="url" placeholder="网址" maxLength={4096}
        accessibilityLabel="收藏网址" value={url()} onChange={url.set} onSubmit={save} />
      <TextField testID="browser-title" placeholder="标题（可选）" maxLength={80}
        accessibilityLabel="收藏标题" value={title()} onChange={title.set} onSubmit={save} />
      <Checkbox testID="browser-pin" label="在新标签页显示" checked={shortcut()} onChange={shortcut.set} />
      <If when={error()}><Text testID="browser-warning" style={{ fontSize: 13, color: token("destructive") }}>{error()}</Text></If>
      <View style={{ ...row, gap: 8, justifyContent: "flex-end" }}>
        <Button size="small" appearance="subtle" label="取消" onPress={() => p.setForm("list")} />
        <Button testID="browser-save" size="small" label="保存" disabled={!editable() || !url().trim()} onPress={save} />
      </View>
    </View>;
  }
  return <View style={{ flex: 1, gap: 12, paddingHorizontal: 14 }}>
    <TextField testID="browser-filter" type="search" accessibilityLabel="搜索收藏和便签"
      placeholder="搜索收藏和便签" value={query()} onChange={query.set} />
    <Scroll style={{ flex: 1 }} contentStyle={{ gap: 5, paddingBottom: 12 }}>
      <View style={{ ...row, justifyContent: "space-between" }}>
        <Text style={panelTitle()}>{"网页收藏   " + links().length}</Text>
        <Tool text small id="browser-add" label="收藏" icon="plus" press={() => p.setForm("add")} disabled={!editable()} />
      </View>
      <If when={p.form !== "list"}>{() => form()}</If>
      <If when={!links().length}><Text style={{ ...muted(), paddingVertical: 8 }}>
        {query() ? "没有匹配的收藏" : "点击「收藏」添加第一个网址"}
      </Text></If>
      <Each of={links()}>{(item, index) =>
        <View style={{ ...row, gap: 4 }}>
          <Link link={item()} testID={"browser-link-" + index()} open={p.open} />
          <Tool icon="close" label={"移除 " + item().title} id={"browser-remove-" + index()} small disabled={!editable()}
            press={() => { message.set(""); library.remove(item()); }} />
        </View>
      }</Each>
      <View style={{ height: 1, backgroundColor: token("border"), marginVertical: 10 }} />
      <View style={{ ...row, justifyContent: "space-between" }}>
        <Text style={panelTitle()}>{"本机便签   " + notes().length}</Text>
        <Tool id="browser-write" icon="note" text small label="写便签" press={p.notes} />
      </View>
      <If when={!notes().length}><Text style={{ ...muted(), lineHeight: 19 }}>
        {query() ? "没有匹配的便签" : "在「阅读便签」中保存摘录后，可在这里搜索和复制。"}
      </Text></If>
      <Each of={notes()}>{(text, index) =>
        <View style={{ backgroundColor: token("muted"), borderRadius: 4, gap: 4, padding: 10 }}>
          <View selectable><Text style={{ color: token("foreground"), fontSize: 14, lineHeight: 20 }}>{text()}</Text></View>
          <View style={{ ...row, justifyContent: "flex-end" }}>
            <Tool small icon="copy" label="复制便签" id={"browser-copy-" + index()} press={() => void copy(text())} />
            <Tool small icon="close" label="移除便签" id={"browser-delete-" + index()} disabled={!editable()}
              press={() => { message.set(""); library.remove(text()); }} />
          </View>
        </View>
      }</Each>
    </Scroll>
    <View style={{ ...row, minHeight: 44, borderTopWidth: 1, borderColor: token("border") }}>
      <Text testID="browser-status" accessibilityLiveRegion="polite" style={{ ...muted(), flex: 1 }}>
        {store.error() ? (store.dirty() ? "保存失败" : "读取失败，收藏夹只读") :
          !store.ready() ? "正在读取…" : store.dirty() ? "保存中…" : library.undo() ? "已移除" : message() || "仅保存在本机"}
      </Text>
      <If when={!!store.error()}>
        <Button label="重试" appearance="subtle" size="small" onPress={() => void (store.dirty() ? store.flush() : store.reload())} />
      </If>
      <If when={!!library.undo()}>
        <Button testID="browser-undo" label="撤销" size="small" appearance="subtle" onPress={library.restore} />
      </If>
    </View>
  </View>;
}
