import { cleanup, effect, signal, token, type JSX, type ScrollRef } from "nsh";
import { Button as Press } from "nsh/base";
import {
  Button, defineStyledComponent, FocusScope, type FocusManager, type TailwindProps,
  Scroll, Text, TextField, Tooltip, useI18n, View,
} from "maomi-ui";
import { canMountWebView, WebView } from "./index";
import type { BrowserController, BrowserTab } from "./controller";

export * from "./controller";

interface BrowserPart extends TailwindProps {
  browser: BrowserController;
  testID?: string;
}

export interface BrowserTabsProps extends Omit<BrowserPart, "browser"> {
  /** The strip can also sit over an existing application's own tab model. */
  browser: Pick<BrowserController, "tabs" | "selected" | "select" | "close">;
  vertical?: boolean;
  newTabTitle?: string;
  renderIcon?: (tab: BrowserTab) => JSX.Element;
  onSelect?: (id: number) => void;
  onClose?: (id: number) => void;
  /** A new-tab button or other actions after the last tab. */
  end?: JSX.Element;
}

const ring = "focus-visible:outline-2! focus-visible:outline-ring!";
const row = { flexDirection: "row", alignItems: "center" } as const;

const minTab = 108, maxTab = 222, gap = 2, tabHeight = 36, arrow = 28;

export const BrowserTabs = defineStyledComponent<BrowserTabsProps>("webview.Tabs", [], props => {
  const i18n = useI18n();
  const zh = () => i18n.locale().startsWith("zh");
  const title = (tab: BrowserTab) => !tab.start && tab.page ? tab.page.state().title :
    props.newTabTitle ?? (zh() ? "新建标签页" : "New tab");
  const prefix = () => props.testID ?? "web";
  const selected = (tab: BrowserTab) => props.browser.selected().id === tab.id;
  const length = signal(0), end = signal(0), offset = signal(0);
  const count = () => props.browser.tabs().length;
  const room = () => Math.max(0, length() - (props.end ? end() + gap : 0));
  const overflow = () => !props.vertical && count() * (minTab + gap) - gap > room();
  const available = () => Math.max(0, room() - (overflow() ? 2 * arrow : 0));
  const slots = () => Math.max(1, overflow() ? Math.floor((available() + gap) / (minTab + gap)) : count());
  const extent = () => props.vertical ? tabHeight :
    Math.max(minTab, Math.min(maxTab, Math.floor((available() + gap) / slots()) - gap));
  const content = () => Math.max(0, count() * (extent() + gap) - gap);
  const viewport = () => Math.min(available(), overflow() ? slots() * (extent() + gap) - gap : content());
  const tight = () => !props.vertical && extent() < 142;
  const limit = () => content() - viewport();
  let scroll: ScrollRef | undefined;
  function move(to: number) {
    const target = Math.max(0, Math.min(to, limit()));
    offset.set(target);
    scroll?.scrollTo(props.vertical ? { y: target } : { x: target });
  }
  // Only follow selection or layout changes. Manual scrolling must not snap back.
  effect(() => {
    const index = props.browser.tabs().indexOf(props.browser.selected());
    const stride = extent() + gap;
    const start = index * stride;
    const last = start + extent(), size = viewport();
    if (index < 0 || !size) return;
    // NSH applies the new content bounds at layout, after this effect.
    const tick = requestAnimationFrame(() => {
      const current = props.vertical ? offset() : Math.round(offset() / stride) * stride;
      move(Math.min(start, Math.max(current, last - size)));
    });
    cleanup(() => cancelAnimationFrame(tick));
  });
  function step(by: number) {
    const stride = extent() + gap;
    move((Math.round(offset() / stride) + by * slots()) * stride);
  }
  function arrowButton(next: boolean) {
    const label = next ? (zh() ? "向右滚动标签页" : "Scroll tabs right") : (zh() ? "向左滚动标签页" : "Scroll tabs left");
    const disabled = () => next ? offset() >= limit() - 1 : offset() <= 1;
    return <Press testID={prefix() + (next ? "-scroll-next" : "-scroll-prev")} class={ring}
      accessibilityLabel={label} tooltip={<Tooltip label={label} />} disabled={disabled()}
      onPress={() => step(next ? 1 : -1)}
      style={{ ...row, justifyContent: "center", width: arrow, height: 30, borderRadius: 3, opacity: disabled() ? 0.35 : 1 }}
      hoverStyle={{ backgroundColor: token("secondary") }}>
      <Text style={{ fontSize: 22, color: token("foreground") }}>{next ? "›" : "‹"}</Text>
    </Press>;
  }
  return <View role="tablist" class={props.class} classList={props.classList} testID={prefix() + "-tabs"}
    onLayout={e => length.set(props.vertical ? e.bounds.size.height : e.bounds.size.width)}
    style={props.vertical ? { flex: 1, minHeight: 0 } : { ...row, minWidth: 0, height: tabHeight }}>
    <If when={overflow()}>{arrowButton(false)}</If>
    <Scroll testID={prefix() + "-strip"} direction={props.vertical ? "vertical" : "horizontal"}
      scrollRef={ref => { scroll = ref; }} scrollbar={!!props.vertical}
      onScroll={e => offset.set(props.vertical ? e.offset.y : e.offset.x)}
      style={props.vertical ? { height: viewport(), minHeight: 0 } : { height: tabHeight, width: viewport() }}
      contentStyle={props.vertical ? { gap } : { ...row, gap }}>
      <Each of={props.browser.tabs()} key={tab => tab.id}>{tab =>
        <View style={{ ...row, height: tabHeight, flexShrink: 0, width: props.vertical ? "100%" : extent(),
          paddingRight: 4, borderTopLeftRadius: 4, borderTopRightRadius: 4,
          borderBottomLeftRadius: props.vertical ? 4 : 0, borderBottomRightRadius: props.vertical ? 4 : 0,
          backgroundColor: selected(tab()) ? token("card") : "transparent", overflow: "hidden" }}
          hoverStyle={{ backgroundColor: token(selected(tab()) ? "card" : "secondary") }}>
          <If when={selected(tab())}>
            <View style={{ position: "absolute", top: 0, left: 0, backgroundColor: token("primary"),
              width: props.vertical ? 3 : "100%", height: props.vertical ? "100%" : 2 }} />
          </If>
          <Press testID={prefix() + "-tab-" + tab().id} selected={selected(tab())} role="tab"
            accessibilityLabel={title(tab())} tooltip={<Tooltip label={title(tab())} />}
            class={ring} style={{ ...row, flex: 1, minWidth: 0, height: 34, paddingLeft: tight() ? 6 : 10, gap: tight() ? 5 : 8, overflow: "hidden" }}
            onPress={() => (props.onSelect ?? props.browser.select)(tab().id)}>
            {props.renderIcon?.(tab())}
            <Text style={{ flex: 1, minWidth: 0, color: token("foreground"), fontSize: 13, numberOfLines: 1 }}>{title(tab())}</Text>
          </Press>
          <Press testID={prefix() + "-close-" + tab().id} class={ring}
            accessibilityLabel={(zh() ? "关闭标签页 " : "Close tab ") + title(tab())}
            tooltip={<Tooltip label={zh() ? "关闭标签页" : "Close tab"} />}
            style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center", borderRadius: 3 }}
            hoverStyle={{ backgroundColor: token("border") }} onPress={() => (props.onClose ?? props.browser.close)(tab().id)}>
            <Text style={{ fontSize: 17, color: token("foreground") }}>×</Text>
          </Press>
        </View>
      }</Each>
    </Scroll>
    <If when={overflow()}>{arrowButton(true)}</If>
    <If when={props.end}>
      <View style={props.vertical ? { marginTop: gap } : { marginLeft: gap }}
        onLayout={e => end.set(props.vertical ? e.bounds.size.height : e.bounds.size.width)}>{props.end}</View>
    </If>
  </View>;
});

export interface BrowserAddressBarProps extends BrowserPart {
  managerRef?: (manager: FocusManager) => void;
  placeholder?: string;
  leading?: JSX.Element;
  trailing?: JSX.Element;
  onEdit?: (value: string) => void;
  onSubmit?: (value: string) => void;
}

/** Native navigation updates the display, without taking over an in-progress edit. */
export const BrowserAddressBar = defineStyledComponent<BrowserAddressBarProps>("webview.AddressBar", [], props => {
  const focused = signal(false);
  const i18n = useI18n();
  const hint = () => props.placeholder ?? (i18n.locale().startsWith("zh") ? "输入网址" : "Enter address");
  return <View class={props.class} classList={props.classList}
    onFocusIn={() => focused.set(true)} onFocusOut={() => focused.set(false)}
    style={{ ...row, flex: 1, minWidth: 0, height: 35, borderRadius: 5, paddingLeft: 12, paddingRight: 4,
      gap: 7, borderWidth: 1.5, borderColor: token(focused() ? "ring" : "border"),
      backgroundColor: token(focused() ? "card" : "muted") }}>
    {props.leading}
    <View style={{ flex: 1, minWidth: 0 }}>
      <FocusScope managerRef={props.managerRef}>
        <TextField focusId="url" testID={props.testID ?? "web-address"} accessibilityLabel={hint()}
          placeholder={hint()} maxLength={4096} selectTextOnFocus autoComplete="off"
          class="h-[30px] p-0 border-0 bg-transparent focus-visible:outline-0"
          value={props.browser.address()} onChange={value => { props.browser.edit(value); props.onEdit?.(value); }}
          onSubmit={value => (props.onSubmit ?? props.browser.navigate)(value)} />
      </FocusScope>
    </View>
    {props.trailing}
  </View>;
});

export interface BrowserViewportProps extends BrowserPart {
  start?: JSX.Element;
  /** Hide native surfaces while an app-owned dialog covers the viewport. */
  hidden?: boolean;
  renderError?: (reason: string, retry: () => void) => JSX.Element;
}

/** Key by page identity, not tab position. Hidden native views retain history, forms and scroll position. */
export const BrowserViewport = defineStyledComponent<BrowserViewportProps>("webview.Viewport", [], props => {
  const available = signal<boolean>();
  const i18n = useI18n();
  let alive = true;
  cleanup(() => { alive = false; });
  async function probe() {
    available.set(undefined);
    const result = await canMountWebView();
    if (alive) available.set(result);
  }
  void probe();
  const issue = () => {
    const state = props.browser.state();
    if (!state) return "";
    if (available() === false) return "ERR_FEATURE_UNAVAILABLE_ON_PLATFORM";
    if (state.phase === "failed") return state.error || "load_error";
    return state.phase === "stopped" ? "stopped" : "";
  };
  function retry() {
    if (available() === false) void probe();
    else props.browser.reload();
  }
  return <View class={props.class} classList={props.classList}
    style={{ flex: 1, minWidth: 0, display: props.hidden ? "none" : "flex" }}>
    <If when={!props.browser.page()}>{props.start}</If>
    <If when={issue()}>{reason => props.renderError?.(reason(), retry) ??
      <View class="flex-1 items-center justify-center gap-3">
        <Text color="default">{reason()}</Text>
        <Button label={i18n.locale().startsWith("zh") ? "重试" : "Retry"} onPress={retry} />
      </View>
    }</If>
    <If when={available()}>
      <Each of={props.browser.tabs().filter(tab => tab.page)} key={tab => tab.page}>{tab =>
        <View style={props.browser.page() === tab().page && !issue() && !props.hidden ? { flex: 1 } : { display: "none" }}>
          <WebView {...tab().page!.props} style={{ flex: 1 }} testID={(props.testID ?? "web-page") + "-" + tab().id} />
        </View>
      }</Each>
    </If>
  </View>;
});
