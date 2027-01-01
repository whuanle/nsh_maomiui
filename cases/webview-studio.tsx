import * as css from "./webview-studio.css.ts";
import { cleanup, computed, effect, keymap, openUrl, Picker, signal } from "nsh";
import {
  Badge, Button, FocusScope, type FocusManager, Progress, Scroll, Text, TextField, useLayoutWidth, usePageActive, View,
} from "maomi-ui";
import {
  canMountWebView, createWebPage, webAddress, WebView, type WebPage, type WebSource,
} from "maomi-ui-webview";
import { sampleDocument } from "./webview-document";

const docs = "https://docs.python.org/3/";
const errors: Record<string, string> = {
  ERR_ACCESS_DENIED: "导航目标不在当前标签允许的站点内，或应用未获得访问权限。",
  ERR_FEATURE_UNAVAILABLE_ON_PLATFORM: "浏览器引擎不可用，请检查系统 WebView 运行环境。",
  ERR_NSH_WEBVIEW_TERMINATED: "网页进程已退出，请重新载入。",
  timeout: "等待网页超时，请检查网络连接。",
  untrusted: "内置页面发生了意外跳转，通信已关闭。",
};
const labels = { loading: "正在加载", idle: "准备中", ready: "已载入", failed: "加载失败", stopped: "已停止", disposed: "已关闭" };

interface Tab {
  id: number;
  page: WebPage;
  note: () => string;
  send: () => void;
}

interface AddressProps {
  page: WebPage;
  value: string;
  compact: boolean;
  onChange: (value: string) => void;
  submit: (value: string) => void;
  reload: () => void;
  managerRef: (manager: FocusManager) => void;
}

/** Can be composed with any WebPage. The owner decides how to handle a new host. */
export function WebAddressBar(props: AddressProps) {
  const state = () => props.page.state();
  return (
    <View class={css.toolbar} role="toolbar">
      <Button testID="web-back" label="←" appearance="subtle" disabled={!state().canGoBack}
        accessibilityLabel="后退" onPress={() => props.page.back()} />
      <Button testID="web-forward" label="→" appearance="subtle" disabled={!state().canGoForward}
        accessibilityLabel="前进" onPress={() => props.page.forward()} />
      <Button testID="web-refresh" appearance="subtle" label={state().phase === "loading" ? "停止" : "刷新"}
        size="small" onPress={() => state().phase === "loading" ? props.page.stop() : props.reload()} />
      <View class={css.address}>
        <FocusScope managerRef={props.managerRef}>
          <TextField focusId="url" testID="web-address" type="url" accessibilityLabel="网页地址" value={props.value}
            placeholder={props.compact ? "输入网址" : "输入网址，例如 docs.python.org"} maxLength={4096}
            autoComplete="off" selectTextOnFocus onChange={props.onChange} onSubmit={props.submit} />
        </FocusScope>
      </View>
      <Button testID="web-go" label="前往" size="small" disabled={!props.value.trim()}
        onPress={() => props.submit(props.value)} />
    </View>
  );
}

export interface BrowserActions {
  open: (url: string) => void;
  home: () => void;
}
export interface WebViewStudioProps {
  /** A host may observe the active tab. Do not expose a native ref to page scripts. */
  onActivePage?: (page?: WebPage) => void;
  /** Only a bundled, trusted page can replace the new-tab document. */
  startPage?: { title: string; create: typeof sampleDocument };
  /** Native shortcuts and bookmarks use the same tab limit and URL validation as the address bar. */
  onActions?: (actions?: BrowserActions) => void;
}

export function WebViewStudio(props: WebViewStudioProps = {}) {
  let alive = true, next = 0, probe = 0;
  let focus: FocusManager | undefined;
  const pageActive = usePageActive();
  const layout = useLayoutWidth();
  const compact = () => layout.width() < 640;
  const available = signal<boolean | undefined>(undefined);
  const message = signal("");
  const external = signal("");
  const address = signal("");
  let editing = false;

  function tab(source?: WebSource): Tab {
    const id = ++next;
    const note = signal("");
    const local = source ? undefined : (props.startPage?.create ?? sampleDocument)(value => note.set("收到便签　" + value));
    const page = createWebPage(source ?? { kind: "document", title: props.startPage?.title ?? "通信示例", document: local! }, {
      verifyHistory: source?.kind === "url" && webAddress(source.url)?.origin === "https://docs.python.org",
    });
    let sent = 0;
    return {
      id, page, note,
      send() {
        if (!local || page.state().phase !== "ready") return;
        const text = "来自 Maomi 的第 " + (++sent) + " 条消息";
        const start = performance.now();
        local.request(text, value => {
          if (value !== text) throw Error();
          return value;
        }).then(() => {
          if (page.state().phase === "ready") note.set("网页已确认　" + Math.round(performance.now() - start) + " ms");
        }, () => {
          if (page.state().phase === "ready") note.set("网页没有确认，请重试。");
        });
      },
    };
  }
  const home = tab();
  const tabs = signal([home]);
  const selected = signal(home);
  const current = () => selected().page;
  const state = () => current().state();
  const remote = () => current().source.kind === "url";
  const local = () => current().source.kind === "document";
  const url = computed(() => state().url);
  effect(() => {
    const value = url();
    if (!editing) address.set(value);
  });
  effect(() => props.onActivePage?.(current()));

  async function check() {
    const turn = ++probe;
    available.set(undefined);
    const ok = await canMountWebView();
    if (alive && turn === probe) available.set(ok);
  }
  void check();
  function select(item: Tab) {
    editing = false;
    external.set("");
    message.set("");
    selected.set(item);
    address.set(item.page.state().url);
  }
  function add(source?: WebSource) {
    if (tabs().length >= 6) {
      message.set("最多打开 6 个标签，请先关闭一个。");
      return;
    }
    const item = tab(source);
    tabs.update(rows => [...rows, item]);
    select(item);
  }
  function replace(source?: WebSource) {
    const old = selected();
    const item = tab(source);
    select(item);
    tabs.update(rows => rows.map(row => row === old ? item : row));
    old.page.dispose();
  }
  function close(item: Tab) {
    if (tabs().length === 1) { replace(); return; }
    const index = tabs().indexOf(item);
    const rest = tabs().filter(row => row !== item);
    if (selected() === item) select(rest[Math.min(index, rest.length - 1)]);
    tabs.set(rest);
    item.page.dispose();
  }
  function submit(input: string) {
    const next = webAddress(input);
    if (!next) {
      message.set("请输入有效的 HTTP 或 HTTPS 网址，不要在地址中填写账号密码。");
      return;
    }
    editing = false;
    message.set("");
    if (current().load(next.href)) address.set(next.href);
    else add({ kind: "url", url: next.href });
  }
  props.onActions?.({
    open(input) {
      const url = webAddress(input);
      const existing = url && tabs().find(item => item.page.state().url === url.href);
      if (existing) select(existing);
      else { external.set(""); submit(input); }
    },
    home() {
      const existing = tabs().find(item => item.page.source.kind === "document");
      if (existing) select(existing);
      else add();
    },
  });
  function reload() {
    const source = current().source;
    if (remote() && state().phase === "ready" && current().reload()) return;
    if (source.kind === "url") replace({ ...source, url: state().url });
    else replace(source.kind === "html" ? source : undefined);
  }
  async function openFile() {
    try {
      const [item] = await Picker.pickFiles({ filters: [{ name: "HTML", extensions: ["html", "htm"] }], maxSize: 1024 * 1024 });
      if (!item || !alive) return;
      if (!item.file || !/\.html?$/i.test(item.name)) {
        message.set("请选择不超过 1 MB 的 HTML 文件。");
        return;
      }
      const html = new TextDecoder("utf-8", { fatal: true }).decode(await item.file.arrayBuffer());
      if (alive) add({ kind: "html", title: item.name, html });
    } catch { if (alive) message.set("无法读取文件，请检查选择权限和 UTF-8 编码。"); }
  }
  function confirmExternal() {
    const next = webAddress(address());
    if (!next) { message.set("请先输入有效的网页地址。"); return; }
    external.set(next.href);
  }
  async function leave() {
    const target = external();
    external.set("");
    if (!target) return;
    try {
      if (!(await openUrl(target)).opened) throw Error();
    } catch { if (alive) message.set("系统无法打开该网址，请检查浏览器和应用权限。"); }
  }
  effect(() => {
    if (!pageActive() || external()) return;
    cleanup(keymap.bind({
      "mod+l": () => focus?.focus("url"),
      "mod+t": () => add(),
      "mod+r": () => reload(),
      "alt+left": () => current().back(),
      "alt+right": () => current().forward(),
    }, { when: "always" }));
  });
  cleanup(() => {
    alive = false;
    for (const item of tabs()) item.page.dispose();
    props.onActivePage?.(undefined);
    props.onActions?.(undefined);
  });

  const mode = () => local() ? "本机通信" : remote() ? "独立会话" : "只读文件";
  const error = () => available() === false ? errors.ERR_FEATURE_UNAVAILABLE_ON_PLATFORM :
    state().phase === "stopped" ? "加载已停止，可重新载入。" :
    state().phase === "failed" ? errors[state().error ?? ""] ?? "页面无法加载，请检查网址和网络连接。" : "";
  return (
    <View class={css.browser} onLayout={layout.onLayout}>
      <View class={css.tabStrip}>
        <Scroll direction="horizontal" style={css.scroll}>
          <View class={css.tabs}>
            <Each of={tabs()}>
              {item => (
                <View class={selected() === item() ? css.activeTab :
                  css.inactiveTab}>
                  <Button label={item().page.state().title.slice(0, 21)} size="small" testID={"web-tab-" + item().id}
                    appearance="subtle" selected={selected() === item()} onPress={() => select(item())} />
                  <Button label="×" size="small" appearance="subtle" accessibilityLabel="关闭标签"
                    testID={"web-close-" + item().id} onPress={() => close(item())} />
                </View>
              )}
            </Each>
          </View>
        </Scroll>
        <Button label="＋" testID="web-new" accessibilityLabel="新建标签" appearance="secondary"
          size="small" disabled={tabs().length >= 6} onPress={() => add()} />
      </View>
      <WebAddressBar page={current()} compact={compact()} value={address()} managerRef={m => focus = m}
        onChange={value => { editing = true; address.set(value); message.set(""); external.set(""); }}
        submit={submit} reload={reload} />
      <View class={css.commands}>
        <Button label="Python 文档" testID="web-docs" appearance="subtle" size="small"
          onPress={() => add({ kind: "url", url: docs })} />
        <Button label="本地 HTML" testID="web-file" appearance="subtle" size="small" onPress={() => void openFile()} />
        <If when={remote()}>
          <Button label={current().props.javaScriptEnabled ? "停用脚本" : "启用脚本"} testID="web-script"
            appearance="subtle" size="small" onPress={() => replace({ kind: "url", url: state().url,
              javaScript: !current().props.javaScriptEnabled })} />
        </If>
        <Button testID="web-external" size="small" label="外部打开" appearance="subtle"
          disabled={!address().trim()} onPress={confirmExternal} />
        <If when={!compact()}><View class={css.fillClass} /></If>
        <If when={local() && available()}>
          <Button label="向网页发送" size="small" testID="web-send" appearance="secondary"
            disabled={state().phase !== "ready"} onPress={() => selected().send()} />
        </If>
      </View>
      <If when={message()}>
        <Text testID="web-alert" color="danger" variant="body" class={css.webAlert}>{message()}</Text>
      </If>
      <If when={external()}>
        <View class={css.errorPage}>
          <Text color="default" variant="title" class={css.emphasis}>使用系统浏览器打开？</Text>
          <Text color="default" variant="body">{external()}</Text>
          <Text variant="body" class={css.mutedClass}>外部浏览器将使用自己的登录状态和浏览记录。</Text>
          <View class={css.recoveryActions}>
            <Button label="取消" testID="web-cancel" appearance="secondary" onPress={() => external.set("")} />
            <Button label="继续打开" testID="web-confirm" onPress={() => void leave()} />
          </View>
        </View>
      </If>
      <If when={!external() && error()}>
        <View class={css.emptyState}>
          <Text color="default" variant="title" class={css.emphasis}>暂时无法显示网页</Text>
          <Text color="default" variant="body" testID="web-error">{error()}</Text>
          <View class={css.links}>
            <Button label="重试" testID="web-retry" onPress={() => available() === false ? void check() : reload()} />
            <If when={available()}>
              <Button label="回到示例" appearance="secondary" onPress={() => add()} />
            </If>
          </View>
        </View>
      </If>
      <If when={available() === undefined}><Text color="default" class={css.message}>正在检查浏览器引擎…</Text></If>
      <If when={available()}>
        <Each of={tabs()}>
          {item => (
            <View style={item() === selected() && !external() && !error() ? css.fill : css.hidden}>
              <WebView {...item().page.props} testID={"web-page-" + item().id} style={css.fill} />
            </View>
          )}
        </Each>
      </If>
      <View class={css.statusBar}>
        <Badge variant="outlined" label={mode()} />
        <Text testID="web-status" variant="caption" color="default">
          {available() === false ? "不可用" : labels[state().phase]}
        </Text>
        <View class={css.fillClass}>
          {state().phase === "loading" ? <Progress size="small" indeterminate /> : (
            <Text testID="web-note" variant="caption" class={css.mutedClass}>
              {selected().note() || (remote() ? state().title.slice(0, compact() ? 12 : 48) : local() ? "" : "脚本已禁用")}
            </Text>
          )}
        </View>
        <If when={state().elapsedMs !== undefined}>
          <Text testID="web-time" variant="caption" class={css.mutedClass}>{state().elapsedMs + " ms"}</Text>
        </If>
      </View>
    </View>
  );
}
