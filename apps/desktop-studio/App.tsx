import { cleanup, colorScheme, mount, Scroll, signal, Text, token, View } from "nsh";
import { Button as Row } from "nsh/base";
import { Application } from "nsh/desktop";
import { Button, createThemeEnvironment, Svg, Switch, ThemeProvider, useLayoutWidth } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { ProgressRing } from "maomi-ui-designs";
import { desktopTools, DesktopConnectionPanel } from "maomi-ui-designs/desktop";
import { DesktopMotion } from "../../cases/desktop-motion";
import { localDevice } from "../../cases/desktop-sources";
import { desktopPreferences, DesktopSettings, DesktopWorkspace } from "../../cases/desktop-workspace";
import { Icon } from "./Icons";
import { Queue } from "./Queue";
import { size, useTransfers } from "./Transfers";
import icon from "./icon.svg";

const pages = [
  ["files", "传输队列"], ["notes", "交接便笺"], ["loop", "存储检测"], ["motion", "微交互"], ["settings", "偏好设置"],
] as const;
const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const;
const caption = () => ({ fontSize: 12, color: token("muted-foreground"), lineHeight: 18 });
type Page = (typeof pages)[number][0];

mount(() => {
  const page = signal<Page>("files");
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 880;
  const dark = signal(colorScheme() === "dark");
  const reduced = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: dark() ? "dark" : "light", density: "standard", motion: reduced() ? "reduced" : "normal",
  }));
  const preferences = desktopPreferences();
  const device = localDevice(zh => zh);
  const q = useTransfers();
  const { summary } = q;
  let notesGuard: (() => Promise<boolean>) | undefined;
  let quitting = false;
  async function quit() {
    if (quitting) return;
    quitting = true;
    try {
      if (await q.beforeQuit(notesGuard)) { Application.quit(); return; }
    } catch { q.notice.set("未能确认退出，请先检查未保存的便笺。"); }
    quitting = false;
    Application.cancelQuitRequest();
  }
  cleanup(Application.on("quitRequest", quit));

  return <Window id="main" title="Maomi Transfer" restoreBounds closeOnPress={false} onClosePress={quit}
    defaultSize={{ width: 1050, height: 770 }} minSize={{ width: 680, height: 530 }}>
    <ThemeProvider value={theme} kits={[desktopTools]}>
      <View style={{ flex: 1, flexDirection: "row", backgroundColor: token("card") }} onLayout={layout.onLayout}>
        <View style={{ width: narrow() ? 156 : 222, backgroundColor: token("background"),
          borderRightWidth: 1, borderColor: token("border"), padding: narrow() ? 10 : 16, gap: 14 }}>
          <View style={{ ...row, paddingHorizontal: 5, height: 52 }}>
            <Svg src={icon} alt="" style={{ width: 34, height: 34 }} />
            <Text style={{ fontSize: 17, fontWeight: "700", color: token("foreground") }}>
              {narrow() ? "Transfer" : "Maomi Transfer"}
            </Text>
          </View>
          <Scroll style={{ flex: 1 }} contentStyle={{ gap: 6 }}>
            {pages.map(([id, title]) => {
              const active = () => page() === id;
              const color = () => token(active() ? "accent-foreground" : "foreground");
              return <Row testID={"page-" + id} class="focus-visible:outline-2! focus-visible:outline-ring!"
                accessibilityLabel={title} selected={active()} onPress={() => page.set(id)}
                style={{ ...row, paddingHorizontal: 12, height: 42, borderRadius: 9 }}
                selectedStyle={{ backgroundColor: token("accent") }} hoverStyle={{ backgroundColor: token("secondary") }}>
                <Icon name={id} color={active() ? color() : token("muted-foreground")} />
                <Text style={{ color: color(), fontWeight: active() ? "600" : "500", fontSize: 14, flex: 1 }}>{title}</Text>
                <If when={id === "files" && q.entries().length > 0}>
                  <Text style={{ color: color(), fontSize: 13 }}>{q.entries().length}</Text>
                </If>
              </Row>;
            })}
          </Scroll>
          <View style={{ gap: 12, borderTopWidth: 1, paddingTop: 17, borderColor: token("border") }}>
            <View style={{ ...row, flexWrap: "wrap" }}>
              <ProgressRing size={narrow() ? 46 : 58} label="已核对进度" value={q.percent()} segments={24} />
              <View style={{ gap: 4 }}>
                <Text style={{ color: token("foreground"), fontSize: 13, fontWeight: "600" }}>
                  {q.entries().length ? "已核对 " + size(summary().bytes) : "等待文件"}
                </Text>
                <Text style={caption()}>{"总计 " + size(summary().total ?? 0)}</Text>
              </View>
            </View>
            <Switch testID="transfer-pace" label="演示限速" checked={q.paced()} onChange={q.paced.set} />
            <Switch testID="transfer-theme" label="深色外观" checked={dark()} onChange={dark.set} />
          </View>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Scroll testID="transfer-scroll" style={{ flex: 1, display: page() === "files" ? "flex" : "none" }}
            contentStyle={{ width: "100%", padding: narrow() ? 16 : 28 }}>
            <Queue model={q} />
          </Scroll>
          <Scroll style={{ flex: 1, display: page() === "notes" ? "flex" : "none" }} contentStyle={{ width: "100%", padding: 20 }}>
            <DesktopWorkspace preferences={preferences} visible={page() === "notes"} onGuard={next => { notesGuard = next; }} />
          </Scroll>
          <Scroll style={{ flex: 1, display: page() === "loop" ? "flex" : "none" }} contentStyle={{ width: "100%", padding: 20, gap: 16 }}>
            <Text style={caption()}>连接后测量本机存储的读写延迟。测试消息读回后立即清除，不发送到网络。</Text>
            <DesktopConnectionPanel source={device} testID="probe" visible={page() === "loop"}
              intervalMs={1200} staleAfterMs={5000} alertMs={preferences.values().alert} />
          </Scroll>
          <If when={page() === "motion"}>
            <Scroll style={{ flex: 1 }} contentStyle={{ width: "100%", padding: 20 }}><DesktopMotion /></Scroll>
          </If>
          <If when={page() === "settings"}>
            <Scroll style={{ flex: 1 }} contentStyle={{ width: "100%", padding: 20, gap: 18 }}>
              <Switch testID="transfer-motion" label="减少动效" checked={reduced()} onChange={reduced.set} />
              <DesktopSettings preferences={preferences} />
            </Scroll>
          </If>
          <If when={q.unread() > 0 || !!q.notice()}>
            <View style={{ ...row, backgroundColor: token("accent"), paddingHorizontal: 18, paddingVertical: 8 }}>
              <Text testID="transfer-notice" accessibilityLiveRegion="polite" style={{ flex: 1, color: token("accent-foreground") }}>
                {q.notice() || "本机校验通过 " + q.unread() + " 项"}
              </Text>
              <Button label="知道了" testID="transfer-dismiss" size="small" variant="text"
                onPress={() => q.notice() ? q.notice.set("") : q.unread.set(0)} />
            </View>
          </If>
          <View style={{ ...row, borderTopWidth: 1, borderColor: token("border"), paddingHorizontal: 20, minHeight: 44 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: token(q.connected() ? "primary" : "destructive") }} />
            <Text testID="transfer-state" style={{ ...caption(), flex: 1 }}>
              {(q.connected() ? "本机校验" : "模拟离线") + "    ·    " + (q.paced() ? "演示限速" : "不限速")}
            </Text>
            <Text style={caption()}>{size(summary().speed) + "/s"}</Text>
            <If when={summary().remainingSeconds !== undefined}>
              <Text style={caption()}>{"剩余约 " + summary().remainingSeconds + " 秒"}</Text>
            </If>
            <If when={page() !== "files"}>
              <Button size="small" variant="text" label={"查看队列 " + q.percent() + "%"} onPress={() => page.set("files")} />
            </If>
          </View>
        </View>
      </View>
    </ThemeProvider>
  </Window>;
});
