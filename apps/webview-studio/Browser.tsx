import { computed, keymap, token } from "nsh";
import { Button as Press } from "nsh/base";
import { Button, Progress, Scroll, Text, Tooltip, useLayoutWidth, View } from "maomi-ui";
import { TitleBar } from "maomi-ui/platform";
import { BrowserAddressBar, BrowserTabs, BrowserViewport, type BrowserTab } from "maomi-ui-webview/browser";
import { Home } from "./Home";
import { Icon, Logo, ring, row, SiteIcon, Tool } from "./Icons";
import { Action, HistoryPanel, LibraryPanel, Panel, panelTitle } from "./Panels";
import { useSession, type Session } from "./Session";

const labels = { favorites: "收藏夹", history: "历史记录", menu: "设置及更多", settings: "页面设置" };
const errors: Record<string, string> = {
  ERR_ACCESS_DENIED: "此地址不在应用允许的网页范围内。",
  ERR_FEATURE_UNAVAILABLE_ON_PLATFORM: "系统网页引擎不可用，请检查 WebView 运行环境与应用权限。",
  ERR_NSH_WEBVIEW_TERMINATED: "网页进程已退出，请重新载入。",
  stopped: "已停止加载，可以重新载入。",
  timeout: "等待网页响应超时，请检查网络连接。",
  untrusted: "内置页面发生了意外跳转，通信已关闭。",
};
const divider = () => ({ height: 1, marginVertical: 5, backgroundColor: token("border") });

function PageError(p: { code: string; retry: () => void; home: () => void }) {
  return <View style={{ flex: 1, padding: 32, justifyContent: "center", alignItems: "center", gap: 16 }}>
    <Icon name="globe" size={44} color={token("muted-foreground")} />
    <Text color="default" variant="title">{p.code === "stopped" ? "已停止" : "无法显示此页"}</Text>
    <Text testID="web-error" style={{ color: token("muted-foreground"), fontSize: 14 }}>
      {errors[p.code] ?? "网页加载失败，请检查网址和网络连接。"}
    </Text>
    <View style={{ ...row, gap: 10 }}>
      <Button testID="web-retry" label="重试" onPress={p.retry} />
      <Button label="返回主页" appearance="secondary" onPress={p.home} />
    </View>
  </View>;
}

function Tabs(p: { session: Session; vertical: boolean }) {
  const s = p.session;
  function mark(tab: BrowserTab) {
    if (tab.start) return <Logo size={18} />;
    if (tab.page?.source.kind === "url") return <SiteIcon url={tab.page.state().url} />;
    return <Icon name={tab.local && tab.page?.source.kind === "html" ? "code" : "note"} size={16} color={token("primary")} />;
  }
  return <BrowserTabs browser={s.browser} vertical={p.vertical} renderIcon={mark} onSelect={s.select} onClose={s.close}
    end={<Tool id="web-new" icon="plus" text={p.vertical} label="新建标签页" disabled={!s.browser.canAdd()} press={s.add} />} />;
}

function Toolbar(p: { session: Session; compact: boolean }) {
  const s = p.session;
  const b = s.browser;
  const loading = () => b.state()?.phase === "loading";
  const bookmarked = () => s.library.store.value().links.some(link => link.url === b.state()?.url);
  const leading = () => {
    if (!b.page() || b.editing()) return "search";
    if (!b.state()?.url) return "file";
    return b.state()?.phase === "ready" && b.state()?.url.startsWith("https://") ? "lock" : "info";
  };
  return <View role="toolbar" style={{ ...row, gap: 3, paddingHorizontal: 10, height: 48 }}>
    <Tool id="web-back" label="后退" icon="back" disabled={!b.canBack()} press={() => { s.dismiss(); b.back(); }} />
    <Tool id="web-forward" label="前进" icon="forward" disabled={!b.canForward()} press={() => { s.dismiss(); b.forward(); }} />
    <Tool id="web-refresh" label={loading() ? "停止" : "刷新"} icon={loading() ? "close" : "refresh"} press={s.refresh} />
    <Tool id="browser-home" label="主页" icon="home" press={s.home} />
    <BrowserAddressBar browser={b} managerRef={s.managerRef} class="mx-1" placeholder={p.compact ? "搜索或输入网址" : "搜索或输入 Web 地址"}
      onEdit={s.dismiss} onSubmit={s.submit}
      leading={<Icon name={leading()} size={16} color={token("muted-foreground")} />}
      trailing={<>
        <If when={b.editing() && !!b.address().trim()}>
          <Tool id="web-go" label="前往" icon="forward" small press={() => s.submit(b.address())} />
        </If>
        <Tool id="browser-star" icon="star" label={bookmarked() ? "编辑收藏" : "添加到收藏夹"} filled={bookmarked()}
          disabled={!s.library.editable()} press={() => s.bookmark()} />
      </>} />
    <Tool id="browser-toggle" icon="favorites" label="收藏夹" active={s.panel() === "favorites"} press={() => s.show("favorites")} />
    <Tool id="browser-history" icon="history" label="历史记录" active={s.panel() === "history"} press={() => s.show("history")} />
    <If when={!p.compact}>
      <Tool id="browser-notes" icon="note" label="阅读便签" active={b.page()?.source.kind === "document"} press={s.openNotes} />
    </If>
    <Tool id="browser-more" icon="more" label="设置及更多" active={s.panel() === "menu"} press={() => s.show("menu")} />
  </View>;
}

function FavoritesBar(p: { session: Session }) {
  const s = p.session;
  return <View style={{ ...row, paddingHorizontal: 12, paddingBottom: 5, gap: 8 }}>
    <Scroll direction="horizontal" style={{ flex: 1, height: 28 }} contentStyle={{ ...row, gap: 2 }}>
      <Each of={s.library.store.value().links}>{(link, index) =>
        <Press testID={"browser-bar-" + index()} class={ring} accessibilityLabel={link().title}
          tooltip={<Tooltip label={link().url} />} onPress={() => s.openBookmark(link().url)}
          style={{ ...row, gap: 7, height: 27, borderRadius: 3, paddingHorizontal: 9 }}
          hoverStyle={{ backgroundColor: token("muted") }}>
          <SiteIcon url={link().url} size={15} />
          <Text style={{ color: token("foreground"), fontSize: 12, numberOfLines: 1, maxWidth: 156 }}>{link().title}</Text>
        </Press>
      }</Each>
    </Scroll>
    <View style={{ width: 1, height: 16, backgroundColor: token("border") }} />
    <Tool icon="file" id="web-file" label="本地 HTML" text small press={() => void s.openFile()} />
  </View>;
}

function Menu(p: { session: Session }) {
  const s = p.session;
  const b = s.browser;
  const settings = () => s.panel() === "settings";
  const pref = s.preferences;
  return <Scroll style={{ flex: 1 }} contentStyle={{ paddingHorizontal: 10, paddingBottom: 14 }}>
    <If when={!settings()}>
      <Action id="browser-menu-new" label="新建标签页" icon="plus" hint={keymap.label("mod+t")} press={s.add} disabled={!b.canAdd()} />
      <Action id="browser-menu-reopen" label="重新打开关闭的网页" icon="reopen" hint={keymap.label("mod+shift+t")}
        press={s.reopen} disabled={!b.canReopen()} />
      <Action id="browser-menu-file" label="打开本地 HTML" icon="file" hint={keymap.label("mod+o")} press={() => void s.openFile()} />
      <View style={divider()} />
      <Action id="browser-menu-favorites" icon="favorites" label="收藏夹" press={() => s.show("favorites")} />
      <Action id="browser-menu-history" icon="history" label="历史记录" hint={keymap.label(s.historyKey)} press={() => s.show("history")} />
      <Action id="browser-menu-notes" label="阅读便签" icon="note" press={s.openNotes} />
      <Action id="web-external" icon="external" label="使用系统浏览器打开" disabled={!b.address().trim()} press={s.confirmExternal} />
      <If when={b.page()?.source.kind === "url"}>
        <Action id="web-script" icon="code" label={b.page()?.props.javaScriptEnabled ? "停用此页脚本" : "启用此页脚本"}
          press={() => { b.setJavaScript(!b.page()?.props.javaScriptEnabled); s.dismiss(); }} />
      </If>
      <View style={divider()} />
    </If>
    <Action id="browser-menu-vertical" icon="tabs" label="垂直标签页" hint={pref().vertical ? "开" : "关"} press={() => s.toggle("vertical")} />
    <Action id="browser-menu-bar" icon="star" label="收藏夹栏" hint={pref().bar ? "开" : "关"} press={() => s.toggle("bar")} />
    <Action id="browser-menu-links" icon="newtab" label="新标签页快捷方式" hint={pref().shortcuts ? "开" : "关"}
      press={() => s.toggle("shortcuts")} />
    <Action id="browser-menu-wallpaper" icon="image" label="切换壁纸" hint={pref().sunset ? "赤金山谷" : "霞光湖畔"}
      press={() => s.toggle("sunset")} />
  </Scroll>;
}

export function Browser() {
  const s = useSession();
  const b = s.browser;
  const layout = useLayoutWidth();
  const compact = () => layout.width() < 800;
  const vertical = () => s.preferences().vertical;
  const replacing = () => !!s.panel() && compact();
  const local = () => b.page()?.source.kind === "document";
  const ready = () => b.state()?.phase === "ready";
  const shortcuts = computed(() => s.library.store.value().links.filter(link => link.shortcut));
  return <View onLayout={layout.onLayout} style={{ flex: 1, backgroundColor: token("card") }}>
    <TitleBar style={{ height: 42, backgroundColor: token("background") }}>
      <View style={{ ...row, flex: 1, paddingHorizontal: 9, gap: 7 }}>
        <Tool id="browser-vertical" icon="tabs" label={vertical() ? "使用水平标签页" : "使用垂直标签页"}
          active={vertical()} press={() => s.toggle("vertical")} />
        <If when={!vertical()} else={<Text style={{ ...panelTitle(), flex: 1, numberOfLines: 1, textAlign: "center" }}>
          {(b.state()?.title ?? "新建标签页") + "  –  Maomi Browser"}
        </Text>}>
          <View style={{ flex: 1, minWidth: 0, paddingTop: 6, paddingRight: 14 }}>
            <Tabs session={s} vertical={false} />
          </View>
        </If>
      </View>
    </TitleBar>
    <Toolbar session={s} compact={compact()} />
    <If when={s.preferences().bar}><FavoritesBar session={s} /></If>
    <View style={{ height: 1, backgroundColor: token("border") }} />
    <If when={b.state()?.phase === "loading"}>
      <View testID="web-loading"><Progress size="small" indeterminate /></View>
    </If>
    <If when={s.message()}>
      <View style={{ ...row, paddingHorizontal: 16, paddingVertical: 5, backgroundColor: token("muted") }}>
        <Text role="alert" testID="web-alert" style={{ flex: 1, fontSize: 13, color: token("destructive") }}>{s.message()}</Text>
        <Tool icon="close" id="browser-alert-close" label="关闭提示" small press={s.dismiss} />
      </View>
    </If>
    <View style={{ flex: 1, flexDirection: "row" }}>
      <If when={vertical() && !replacing()}>
        <View style={{ width: compact() ? 154 : 214, backgroundColor: token("background"), padding: 7 }}>
          <Tabs session={s} vertical />
        </View>
      </If>
      <If when={s.external()}>
        <View role="dialog" style={{ flex: 1, justifyContent: "center", alignItems: "flex-start", padding: 32, gap: 14 }}>
          <Text color="default" variant="title">使用系统浏览器打开？</Text>
          <Scroll style={{ maxHeight: 120, width: "100%" }}>
            <Text color="default" variant="body">{s.external()}</Text>
          </Scroll>
          <Text style={{ fontSize: 14, color: token("muted-foreground") }}>外部浏览器将使用自己的登录状态和浏览记录。</Text>
          <View style={{ ...row, gap: 10 }}>
            <Button label="取消" testID="web-cancel" appearance="secondary" onPress={s.dismiss} />
            <Button label="继续打开" testID="web-confirm" onPress={() => void s.leave()} />
          </View>
        </View>
      </If>
      <View style={{ flex: 1, minWidth: 0, display: replacing() || s.external() ? "none" : "flex" }}>
        <BrowserViewport browser={b} hidden={replacing() || !!s.external()}
          start={<Home query={s.query()} edit={s.editQuery} submit={s.submit} shortcuts={shortcuts()}
            showLinks={s.preferences().shortcuts} add={() => s.bookmark(true)} sunset={s.preferences().sunset}
            wallpaper={() => s.toggle("sunset")} settings={() => s.show("settings")} />}
          renderError={(code, retry) => <PageError code={code} retry={retry} home={s.home} />} />
        <If when={b.page() && (b.page()?.source.kind !== "url" || !b.page()?.props.javaScriptEnabled)}>
          <View style={{ ...row, height: 40, paddingHorizontal: 14, borderTopWidth: 1, borderColor: token("border"), gap: 10 }}>
            <Text testID="web-status" style={{ color: token("muted-foreground"), fontSize: 12 }}>
              {ready() ? "已载入" : b.state()?.phase === "loading" ? "正在加载" : ""}
            </Text>
            <Text testID="web-note" style={{ flex: 1, fontSize: 12, color: token("muted-foreground"), numberOfLines: 1 }}>
              {local() ? s.note() : "脚本已禁用"}
            </Text>
            <If when={local()}>
              <Button testID="web-send" size="small" appearance="subtle" label="写便签" disabled={!ready()} onPress={() => void s.focusNote()} />
            </If>
          </View>
        </If>
      </View>
      <If when={s.panel()}>{name =>
        <Panel title={labels[name()]} wide={replacing()} close={s.dismiss}>
          <If when={name() === "favorites"}>
            <LibraryPanel library={s.library} form={s.form()} setForm={s.form.set} current={s.current()} open={s.openBookmark} notes={s.openNotes} />
          </If>
          <If when={name() === "history"}><HistoryPanel browser={b} open={s.submit} reopen={s.reopen} /></If>
          <If when={name() === "menu" || name() === "settings"}><Menu session={s} /></If>
        </Panel>
      }</If>
    </View>
  </View>;
}
