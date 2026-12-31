import { Scroll, signal, Text, token, View, type ScrollRef } from "nsh";
import { Button, typography, useI18n, useTheme } from "maomi-ui";
import {
  canMount, createNavStack, defineWindow, Menu, MenuBar, NavPage, NavStack, Scrollbar, TitleBar,
  Window, WindowHost, WindowManagerProvider, PlatformServicesProvider, usePlatformServices,
} from "maomi-ui/platform";

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
const text = () => ({ ...typography.body, color: token("foreground") });
const muted = () => ({ ...typography.body, color: token("muted-foreground") });
const border = () => ({ borderWidth: 1, borderColor: token("border"), borderRadius: 10, backgroundColor: token("card") });
const entries = [
  ["建立索引", "Build the index"], ["设置快捷键", "Set shortcuts"], ["注册命令", "Register commands"],
  ["加载工作区", "Load the workspace"], ["打开工具面板", "Open tool panels"], ["编辑主题", "Edit a theme"],
  ["调整字体", "Adjust fonts"], ["管理多窗口", "Manage windows"], ["恢复工作区", "Restore the workspace"],
  ["校验配置", "Check settings"], ["导出文档", "Export documents"], ["发布版本", "Publish a release"],
] as const;

function readingState() {
  const lang = useI18n();
  const t = (zh: string, en: string) => lang.locale().startsWith("zh") ? zh : en;
  const selected = signal(0);
  const marked = signal<number[]>([]);
  const title = (index: number) => t(entries[index][0], entries[index][1]);
  const markLabel = () => marked().includes(selected()) ? t("移除书签", "Remove bookmark") : t("添加书签", "Bookmark");
  const mark = () => marked.update(items => items.includes(selected())
    ? items.filter(item => item !== selected()) : [...items, selected()]);
  const summary = () => t("书签", "Bookmarks") + "  " + marked().length + " / " + entries.length;
  return { selected, marked, title, mark, markLabel, summary, t };
}

// The reader state belongs to the page, so re-embedding the window keeps the selected chapter.
const reader = defineWindow<ReturnType<typeof readingState>>({
  name: "gallery-reader", multiple: true,
  options: { title: "Maomi Reader", titleBar: { style: "hidden" }, defaultSize: { width: 470, height: 260 } },
  preview({ params }) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 16, gap: 10 }}>
        <Text style={text()}>{params.title(params.selected()) + "   ·   " + params.summary()}</Text>
        <Text testID="native-detached" style={muted()}>{params.t("已独立打开，点击切换窗口", "Open in a separate window. Click to focus.")}</Text>
      </View>
    );
  },
  render(win) {
    const { t, title, selected, markLabel, mark, summary } = win.params;
    return (
      <View style={{ flex: 1, backgroundColor: token("card") }}>
        <If when={win.mode === "native" && canMount("TitleBar")}>
          <TitleBar testID="native-title" style={{ ...row, minHeight: 40, backgroundColor: token("secondary") }}>
            <Text style={{ ...text(), marginLeft: 12 }}>{t("阅读器 · 拖动标题栏移动窗口", "Reader · Drag the title bar to move")}</Text>
          </TitleBar>
        </If>
        <View style={{ flex: 1, justifyContent: "center", gap: 12, padding: 16 }}>
          <Text style={muted()}>{(win.mode === "native" ? t("独立阅读", "Detached") : t("嵌入阅读", "Embedded")) + "   ·   " + summary()}</Text>
          <Text testID="native-current" style={{ ...typography.heading, color: token("foreground") }}>
            {(selected() + 1) + ".  " + title(selected())}
          </Text>
          <View style={row}>
            <Button size="small" testID="native-mark" label={markLabel()} onPress={mark} />
            <Button size="small" testID="native-next" appearance="secondary" label={t("下一章", "Next")}
              onPress={() => selected.set((selected() + 1) % entries.length)} />
            <If when={win.canPopOut && win.mode === "embedded"}>
              <Button size="small" testID="native-pop" appearance="secondary" label={t("独立打开", "Pop out")} onPress={() => { win.popOut(); }} />
            </If>
            <If when={win.mode === "native"}>
              <Button size="small" testID="native-close" appearance="secondary" label={t("返回主窗口", "Reattach")} onPress={() => { void win.close(); }} />
            </If>
          </View>
        </View>
      </View>
    );
  },
});

export function NativeGallery() {
  const theme = useTheme();
  const state = readingState();
  const services = usePlatformServices();
  const detached = signal(false);
  const { t, selected, title, marked, markLabel, mark, summary } = state;
  const stack = createNavStack(["index"]);
  const scroll = signal<ScrollRef | undefined>(undefined);
  const progress = signal(0);
  const reset = () => {
    selected.set(0);
    marked.set([]);
    stack.popToRoot();
    scroll()?.scrollTo({ y: 0, animated: false });
  };
  const panel = () => ({ ...border(), gap: 10, padding: theme.metrics.panel });
  const actions = () => {
    void Menu.popup([{ label: markLabel(), onSelect: mark }, { type: "separator" }, { label: t("重置", "Reset"), onSelect: reset }]);
  };
  return (
    <View testID="native-gallery" style={{ gap: theme.metrics.panel }}>
      <View style={row}>
        <Text style={{ ...typography.heading, color: token("foreground"), flex: 1 }}>{t("桌面阅读器", "Desktop reader")}</Text>
        <If when={canMount("Window")}>
          <Button testID="native-window" label={t("章节窗口", "Chapter window")} size="small"
            disabled={detached()} onPress={() => detached.set(true)} />
          <Button testID="native-actions" size="small" appearance="secondary" label={t("操作菜单", "Actions")} onPress={actions} />
        </If>
        <Button testID="native-reset" size="small" appearance="secondary" label={t("重置", "Reset")} onPress={reset} />
      </View>
      <If when={canMount("MenuBar")}>
        <MenuBar testID="native-menu" class="flex-row rounded-md bg-secondary py-1"
          titleClass="px-3 py-1 text-foreground rounded hover:bg-accent aria-expanded:bg-accent"
          popupClass="rounded-md p-1 bg-card border border-border" itemClass="px-3 py-2 text-foreground hover:bg-accent focus:bg-accent"
          separatorClass="bg-border h-px my-1" shortcutClass="text-muted-foreground pl-4" />
      </If>
      <If when={!canMount("MenuBar")}>
        <Text testID="native-menu-note" style={muted()}>
          {t("内嵌菜单栏仅支持 Windows 和 Linux。macOS 使用系统菜单栏。", "Inline menus require Windows or Linux. macOS uses the system menu bar.")}
        </Text>
      </If>
      <If when={canMount("NavStack") && canMount("Scrollbar")}>
        <View style={panel()}>
          <View style={row}>
            <Text testID="native-route" style={{ ...text(), flex: 1 }}>
              {stack.routes().length === 1 ? t("章节目录", "Contents") : t("章节目录  /  书签", "Contents  /  Bookmarks")}
            </Text>
            <Text testID="native-progress" style={muted()}>{progress() + "%"}</Text>
          </View>
          <NavStack testID="native-stack" state={stack} style={{ height: 212 }}>
            {name => (
              <NavPage testID={"native-" + name} header={
                <View style={{ ...row, paddingBottom: 10 }}>
                  {name === "index"
                    ? <Button testID="native-open" label={summary()} size="small" onPress={() => stack.push("saved")} />
                    : <Button testID="native-back" label={t("返回目录", "Back to contents")} size="small" onPress={() => stack.pop()} />}
                  <If when={name === "index"}>
                    <Button testID="native-top" label={t("顶部", "Top")} size="small" appearance="secondary" onPress={() => scroll()?.scrollTo({ y: 0 })} />
                    <Button testID="native-end" label={t("末尾", "End")} size="small" appearance="secondary" onPress={() => scroll()?.scrollToEnd()} />
                  </If>
                </View>
              }>
                <View style={{ flex: 1, flexDirection: "row", gap: 10 }}>
                  <Scroll ref={ref => { if (name === "index") scroll.set(ref); }} style={{ flex: 1 }}
                    testID={"native-list-" + name} contentStyle={{ gap: 4 }} scrollbar={name !== "index"}
                    onScroll={({ offset, size, contentSize }) => {
                      if (name === "index") progress.set(Math.max(0, Math.min(100, Math.round(100 * offset.y / Math.max(1, contentSize.height - size.height)))));
                    }}>
                    <If when={name === "saved" && !marked().length}>
                      <Text style={muted()}>{t("在阅读器中添加书签后，这里会列出对应章节。", "Bookmark a chapter in the reader to see it here.")}</Text>
                    </If>
                    {entries.map((_, i) => (
                      <If when={name === "index" || marked().includes(i)}>
                        <Button testID={"native-" + name + "-" + i} size="small" appearance={i === selected() ? "primary" : "secondary"}
                          label={(i + 1) + ".  " + title(i) + (marked().includes(i) ? "   ★" : "")} onPress={() => selected.set(i)} />
                      </If>
                    ))}
                  </Scroll>
                  <If when={name === "index"}>
                    <Scrollbar testID="native-scrollbar" mode="always" scroll={scroll()} accessibilityLabel={t("章节滚动条", "Chapter scrollbar")}
                      style={{ width: 10, backgroundColor: token("secondary"), borderRadius: 5 }}
                      thumbStyle={{ width: 10, borderRadius: 5, backgroundColor: token("primary") }} />
                  </If>
                </View>
              </NavPage>
            )}
          </NavStack>
        </View>
      </If>
      <If when={!canMount("NavStack") || !canMount("Scrollbar")}>
        <Text style={muted()}>{t("此宿主不支持原生导航或滚动条，可在下方切换章节。", "Navigation or scrollbars unavailable. Use Next below.")}</Text>
      </If>
      <If when={detached() && canMount("Window")}>
        <Window id="gallery-chapter" title={title(selected())} defaultSize={{ width: 380, height: 180 }}
          open={detached()} onOpenChange={e => detached.set(e.open)}>
          <View style={panel()}>
            <Text style={text()}>{title(selected())}</Text>
            <Button testID="native-done" label={t("关闭", "Close")} onPress={() => detached.set(false)} />
          </View>
        </Window>
      </If>
      <PlatformServicesProvider services={services}>
        <WindowManagerProvider>
          <WindowHost testID="native-host" window={reader} id="gallery-reader" params={state} mode="embedded"
            style={{ ...border(), overflow: "hidden", height: 174 }} />
        </WindowManagerProvider>
      </PlatformServicesProvider>
      <Text style={muted()}>{canMount("Window")
        ? t("独立打开后可拖动自定义标题栏。关闭窗口后，章节和书签会保留在本页。", "Pop out to drag the custom title bar. Closing the window keeps this chapter and its bookmarks.")
        : t("独立窗口和自定义标题栏需要桌面宿主。", "A desktop host is required for detached windows and custom title bars.")}</Text>
    </View>
  );
}
