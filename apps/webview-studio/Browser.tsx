import { cleanup, Clipboard, computed, effect, keymap, Scroll, signal, Text, token, View } from "nsh";
import { Button as Row } from "nsh/base";
import { Button, Svg, TextField, useLayoutWidth } from "maomi-ui";
import { webAddress, type WebPage } from "maomi-ui-webview";
import { WebViewStudio, type BrowserActions } from "../../cases/webview-studio";
import { useLibrary, type Bookmark } from "./Library";
import { readingPage } from "./Start";
import icon from "./icon.svg";

const row = { flexDirection: "row", alignItems: "center" } as const;
const muted = () => ({ fontSize: 12, color: token("muted-foreground") });
const paths = {
  rail: "M3 5h18v14H3zM9 5v14",
  home: "m3 10 9-7 9 7v10h-6v-7H9v7H3Z",
  link: "M6 4h12v17l-6-4-6 4z",
  copy: "M8 8h12v13H8zM4 16H3V3h13v1",
  plus: "M4 12h16M12 4v16",
  close: "M6 6l12 12M18 6 6 18",
};
function Glyph(props: { name: keyof typeof paths }) {
  return <Svg alt="" fadeDuration={0} style={{ width: 16, height: 16 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" stroke="' +
      token("primary") + '" d="' + paths[props.name] + '"/></svg>'} />;
}

function Tool(props: { name: keyof typeof paths; label: string; id: string; press: () => void; disabled?: boolean }) {
  return <Row testID={props.id} accessibilityLabel={props.label} disabled={props.disabled} onPress={props.press}
    class="items-center justify-center rounded-lg hover:bg-accent focus-visible:outline-2! focus-visible:outline-ring!"
    style={{ width: 30, height: 30 }}>
    <Glyph name={props.name} />
  </Row>;
}

export function Browser() {
  const library = useLibrary();
  const { store, editable } = library;
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 860;
  const collapsed = signal(false);
  const drawer = signal(false);
  const showing = () => narrow() ? drawer() : !collapsed();
  const active = signal<WebPage | undefined>(undefined);
  let actions: BrowserActions | undefined;
  const query = signal("");
  const message = signal("");
  const form = signal(false);
  const title = signal("");
  const url = signal("");
  const error = signal("");
  const current = () => active()?.state();
  const contains = (value: string) => value.toLowerCase().includes(query().trim().toLowerCase());
  const links = computed(() => store.value().links.filter(link => contains(link.title) || contains(link.url)));
  const notes = computed(() => store.value().notes.filter(contains));
  const start = readingPage(async value => {
    if (!library.note(value)) return false;
    query.set("");
    message.set("");
    return store.flush();
  });
  function toggle() {
    if (narrow()) drawer.set(!drawer());
    else collapsed.set(!collapsed());
  }
  function addLink() {
    if (!editable()) return;
    const state = current();
    title.set(state?.url ? state.title.slice(0, 80) : "");
    url.set(state?.url ?? "");
    error.set("");
    message.set("");
    form.set(true);
    if (!showing()) toggle();
  }
  function remove(item: string | Bookmark) {
    message.set("");
    library.remove(item);
  }
  function save() {
    const issue = library.add(title(), url());
    if (issue) { error.set(issue); return; }
    query.set("");
    form.set(false);
    message.set("已收藏");
  }
  async function copy(text: string) {
    try {
      const result = await Clipboard.writeText(text);
      message.set(result === "written" ? "已复制" : result === "requested" ? "已请求复制" : "复制失败");
    } catch { message.set("复制失败"); }
  }
  cleanup(keymap.bind({ "mod+d": addLink }, { when: "always" }));
  effect(() => { if (!narrow()) drawer.set(false); });

  return <View style={{ flex: 1, flexDirection: "row", backgroundColor: token("card") }} onLayout={layout.onLayout}>
    <View testID="browser-rail" style={{ width: showing() ? narrow() ? "100%" : 260 : 54,
      borderRightWidth: 1, borderColor: token("border"), paddingVertical: 12 }}>
      <View style={{ ...row, paddingHorizontal: 12, gap: 9, marginBottom: 18 }}>
        <If when={showing()}>
          <Svg src={icon} alt="" style={{ width: 32, height: 32 }} />
          <Text style={{ flex: 1, fontSize: 17, fontWeight: "700", color: token("foreground") }}>Maomi Browser</Text>
        </If>
        <Tool name="rail" label={showing() ? "收起侧栏" : "打开侧栏"} id="browser-toggle" press={toggle} />
      </View>
      <If when={!showing()}>
        <View style={{ alignItems: "center", gap: 12 }}>
          <Tool name="home" label="阅读便签" id="browser-home-mini" press={() => actions?.home()} />
          <Tool name="link" label="收藏网址" id="browser-add-mini" press={addLink} disabled={!editable()} />
        </View>
      </If>
      <If when={showing()}>
        <View style={{ paddingHorizontal: 14, gap: 12, paddingBottom: 16 }}>
          <Button testID="browser-home" label="阅读便签" iconStart={<Glyph name="home" />}
            appearance={active()?.source.kind === "document" ? "secondary" : "subtle"}
            onPress={() => { drawer.set(false); actions?.home(); }} />
          <TextField testID="browser-filter" type="search" accessibilityLabel="搜索收藏和便签"
            placeholder="搜索收藏和便签" value={query()} onChange={query.set} />
        </View>
        <Scroll style={{ flex: 1 }} contentStyle={{ paddingHorizontal: 12, gap: 6, paddingBottom: 16 }}>
          <View style={{ ...row, paddingLeft: 6 }}>
            <Text style={{ ...muted(), flex: 1, fontWeight: "600" }}>{"网页收藏    " + links().length}</Text>
            <Button testID="browser-add" label="收藏" size="small" appearance="subtle" iconStart={<Glyph name="plus" />}
              onPress={addLink} disabled={!editable()} />
          </View>
          <If when={form()}>
            <View style={{ padding: 10, borderRadius: 10, gap: 8, backgroundColor: token("background") }}>
              <TextField testID="browser-url" type="url" placeholder="网址" maxLength={4096}
                accessibilityLabel="收藏网址" value={url()} onChange={url.set} onSubmit={save} />
              <TextField testID="browser-title" placeholder="标题（可选）" maxLength={80}
                accessibilityLabel="收藏标题" value={title()} onChange={title.set} onSubmit={save} />
              <If when={error()}><Text testID="browser-warning" style={{ fontSize: 13, color: token("destructive") }}>{error()}</Text></If>
              <View style={{ ...row, gap: 8, justifyContent: "flex-end" }}>
                <Button size="small" appearance="subtle" label="取消" onPress={() => form.set(false)} />
                <Button testID="browser-save" size="small" label="保存" disabled={!editable() || !url().trim()} onPress={save} />
              </View>
            </View>
          </If>
          <If when={!links().length}><Text style={{ ...muted(), padding: 7 }}>
            {query() ? "没有匹配的收藏" : "点击「收藏」添加第一个网址"}
          </Text></If>
          <Each of={links()}>{(item, index) =>
            <View style={{ ...row, gap: 3 }}>
              <Row testID={"browser-link-" + index()} accessibilityLabel={item().title + " " + item().url}
                selected={current()?.url === item().url} onPress={() => { drawer.set(false); actions?.open(item().url); }}
                class="focus-visible:outline-2! focus-visible:outline-ring!"
                style={{ ...row, flex: 1, gap: 10, paddingHorizontal: 6, height: 52, borderRadius: 8 }}
                hoverStyle={{ backgroundColor: token("background") }} selectedStyle={{ backgroundColor: token("accent") }}>
                <View style={{ width: 31, height: 31, borderRadius: 9, alignItems: "center",
                  justifyContent: "center", backgroundColor: token("secondary") }}>
                  <Text style={{ fontSize: 15, fontWeight: "600", color: token("primary") }}>{Array.from(item().title)[0]}</Text>
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground"), numberOfLines: 1 }}>{item().title}</Text>
                  <Text style={{ ...muted(), numberOfLines: 1 }}>{webAddress(item().url)?.host}</Text>
                </View>
              </Row>
              <Tool name="close" label={"移除 " + item().title} id={"browser-remove-" + index()} disabled={!editable()}
                press={() => remove(item())} />
            </View>
          }</Each>
          <View style={{ height: 1, backgroundColor: token("border"), marginVertical: 12, marginHorizontal: 6 }} />
          <Text style={{ ...muted(), fontWeight: "600", paddingLeft: 6, marginBottom: 8 }}>{"本机便签    " + notes().length}</Text>
          <If when={!notes().length}><Text style={{ ...muted(), paddingHorizontal: 6, lineHeight: 19 }}>
            {query() ? "没有匹配的便签" : "在新标签页写下便签，保存后可在这里搜索和复制。"}
          </Text></If>
          <Each of={notes()}>{(text, index) =>
            <View style={{ backgroundColor: token("background"), borderRadius: 9, gap: 4, padding: 10 }}>
              <View selectable><Text style={{ color: token("foreground"), fontSize: 14, lineHeight: 20 }}>{text()}</Text></View>
              <View style={{ ...row, justifyContent: "flex-end" }}>
                <Tool name="copy" label="复制便签" id={"browser-copy-" + index()} press={() => void copy(text())} />
                <Tool name="close" label="移除便签" id={"browser-delete-" + index()} disabled={!editable()}
                  press={() => remove(text())} />
              </View>
            </View>
          }</Each>
        </Scroll>
        <View style={{ ...row, minHeight: 38, borderTopWidth: 1, borderColor: token("border"), paddingTop: 10, paddingHorizontal: 16 }}>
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
      </If>
    </View>
    <View style={{ flex: 1, minWidth: 0, display: narrow() && drawer() ? "none" : "flex" }}>
      <WebViewStudio onActivePage={active.set} onActions={value => { actions = value; }} startPage={start} />
    </View>
  </View>;
}
