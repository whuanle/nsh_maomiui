import { batch, colorScheme, computed, effect, mount, Scroll, signal, Text, token, untracked, View } from "nsh";
import { Button, createRouter, createThemeEnvironment, Image, Svg, RouterView, Switch, ThemeProvider, useLayoutWidth, usePersistentState } from "maomi-ui";
import { WindowAdapter, WindowManagerProvider } from "maomi-ui/platform";
import { CopyButton } from "maomi-ui-designs";
import { GlassButton, GlassProvider, GlassSidebar, GlassSurface } from "maomi-ui-designs/glass";
import { GlassStudio, GlassWorkspace } from "../../cases/glass-studio";
import { FocusDesktop } from "./Desktop";
import { duration, localDay, useFocus, type Focus } from "./Focus";
import { Editor, Schedule, Tasks, usePlanner } from "./Planner";
import { History } from "./History";
import { grow, icon, lens, line, muted, panelSettings, row, white } from "./UI";
import logo from "./icon.svg";

const caption = () => ({ fontSize: 13, lineHeight: 20, color: token("muted-foreground") });
const heading = () => ({ color: token("foreground"), fontWeight: "600", fontSize: 16 } as const);

function Preview(props: { focus: Focus; contrast: boolean }) {
  const f = props.focus;
  const dark = () => f.preset() === "smoke";
  const ink = () => props.contrast ? token("foreground") : dark() ? "#ffffff" : "#161830";
  return <View style={{ gap: 12 }}>
    <Text style={heading()}>专注桌面</Text>
    <View style={{ borderRadius: 20, overflow: "hidden", padding: 18, backgroundColor: token("background") }}>
      <If when={!props.contrast}>
        <Image src={f.scene().image} alt="" fadeDuration={0} objectFit="cover"
          style={{ position: "absolute", width: "100%", height: "100%", left: 0, top: 0 }} />
      </If>
      <GlassProvider preset={f.preset()} value={{ fillOpacity: f.opacity() / 100 }}>
        <GlassSurface tone={dark() ? "dark" : "light"} style={{ padding: 22, gap: 10, alignItems: "center" }}>
          <Text style={{ color: ink(), fontWeight: "500", fontSize: 15 }}>{f.status()}</Text>
          <Text style={{ color: ink(), fontWeight: "600", fontSize: 44 }}>{f.time()}</Text>
          <Text style={{ color: ink(), fontSize: 14, numberOfLines: 1 }}>{f.task() || f.scene().label}</Text>
        </GlassSurface>
      </GlassProvider>
    </View>
    <Text testID="preview-material" style={heading()}>
      {(f.global.enabled() ? "全局材质" : "默认材质") + "    " + f.material()}
    </Text>
    <Text style={caption()}>{props.contrast ? "高对比度下使用实色。关闭后将还原所选材质。" : f.global.enabled()
      ? "调节预设和填充不透明度，专注桌面会同步更新。"
      : "点击「全局启用」把左侧材质应用到专注桌面。"}</Text>
    <CopyButton testID="preview-copy" labels={{ idle: "复制桌面材质参数" }} value={
      'createGlassMaterial("' + f.preset() + '", { fillOpacity: ' + f.opacity() / 100 + ' })'} />
  </View>;
}

function Controls(props: {
  focus: Focus; contrast: boolean; dark: boolean; reduced: boolean; back: () => void;
  onContrast(value: boolean): void; onDark(value: boolean): void; onReduced(value: boolean): void;
}) {
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 790;
  return <View style={{ flex: 1, borderRadius: 26, overflow: "hidden", backgroundColor: token("background") }} onLayout={layout.onLayout}>
    <View style={{ ...row, paddingHorizontal: 24, height: 62, borderBottomWidth: 1, borderColor: token("border"),
      backgroundColor: token("card") }}>
      <Text style={{ ...heading(), flex: 1, fontSize: 19 }}>玻璃控制中心</Text>
      <Text style={caption()}>{props.focus.status() + "   " + props.focus.time()}</Text>
      <Button testID="focus-back" label="返回专注桌面" onPress={props.back} />
    </View>
    <Scroll testID="control-scroll" style={{ flex: 1 }} contentStyle={{ width: "100%", alignItems: "center", padding: 22 }}>
      <View style={{ flexDirection: narrow() ? "column" : "row", width: "100%", maxWidth: 1160, gap: 22 }}>
        <View style={{ flex: narrow() ? undefined : 1, minWidth: 0 }}>
          <GlassStudio />
        </View>
        <View style={{ width: narrow() ? "100%" : 272, gap: 18, alignSelf: "flex-start", borderRadius: 20, padding: 18,
          backgroundColor: token("card"), borderWidth: 1, borderColor: token("border") }}>
          <Preview focus={props.focus} contrast={props.contrast} />
          <View style={{ height: 1, backgroundColor: token("border") }} />
          <Text style={heading()}>显示设置</Text>
          <Switch testID="glass-dark" label="深色外观" checked={props.dark} disabled={props.contrast} onChange={props.onDark} />
          <Switch testID="glass-contrast" label="高对比度" checked={props.contrast} onChange={props.onContrast} />
          <Switch testID="glass-motion" label="减少动效" checked={props.reduced} onChange={props.onReduced} />
          <Text style={caption()}>「仅面板」和「局部套件」用于对照控件。打开独立玻璃窗，可以单独调整内容和查看弹窗。</Text>
        </View>
      </View>
    </Scroll>
  </View>;
}

const routes = { home: "/", tasks: "/tasks", calendar: "/calendar", history: "/history", controls: "/controls" };
type Page = keyof typeof routes;
const menu: { key: Page; label: string; compactLabel: string }[] = [
  { key: "home", label: "专注桌面", compactLabel: "专注" },
  { key: "tasks", label: "任务清单", compactLabel: "任务" },
  { key: "calendar", label: "日程安排", compactLabel: "日程" },
  { key: "history", label: "专注记录", compactLabel: "记录" },
  { key: "controls", label: "控制中心", compactLabel: "设置" },
];

// Persist applied settings only. An uncommitted material preview belongs to the control center.
function usePreferences(config: ReturnType<typeof settings>, f: Focus) {
  const collapsed = signal(false);
  const glass = f.global;
  const snapshot = () => ({
    collapsed: collapsed(), dark: config.dark(), contrast: config.contrast(), reduced: config.reduced(),
    enabled: glass.enabled(), preset: glass.preset(), opacity: glass.opacity(),
  });
  const prefs = usePersistentState("maomi.glass.appearance.v1", snapshot(), {
    sync: false,
    validate(value) {
      const v = value as ReturnType<typeof snapshot>;
      return [v?.collapsed, v?.dark, v?.contrast, v?.reduced, v?.enabled].every(flag => typeof flag === "boolean")
        && ["liquid", "mist", "smoke", "amber", "prism"].includes(v.preset)
        && Number.isFinite(v.opacity) && v.opacity >= 0 && v.opacity <= 100;
    },
  });
  let restored = false;
  effect(() => {
    if (!prefs.ready()) return;
    if (!restored) {
      restored = true;
      const v = untracked(prefs.value);
      batch(() => {
        collapsed.set(v.collapsed);
        config.dark.set(v.dark);
        config.contrast.set(v.contrast);
        config.reduced.set(v.reduced);
        glass.update(v.preset, v.opacity);
        glass.set(v.enabled);
      });
    }
    const next = snapshot();
    if (JSON.stringify(next) !== JSON.stringify(untracked(prefs.value))) prefs.set(next);
  });
  return { collapsed, ready: prefs.ready, error: prefs.error, retry: () => { prefs.set(snapshot()); void prefs.flush(); } };
}

function Workspace(props: ReturnType<typeof settings>) {
  const focus = useFocus();
  const router = createRouter({ routes, initial: "/" });
  const go = (name: Page) => { router.replace({ name }); };
  const home = () => go("home");
  const planner = usePlanner(focus, home, () => {
    if (router.current().name !== "calendar") go("tasks");
  });
  const readError = () => !!focus.state.error() && !focus.state.dirty();
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 900;
  const prefs = usePreferences(props, focus);
  const collapsed = prefs.collapsed;
  const compact = () => narrow() || collapsed();
  const loaded = signal(false);
  const pending = computed(() => focus.tasks().filter(t => !t.done).length);
  const today = computed(() => focus.history().reduce((n, s) => n + (localDay(s.ended) === focus.today() ? s.seconds : 0), 0));
  const nav = computed(() => menu.map(m => ({ ...m, icon: icon(m.key, 20),
    testID: m.key === "controls" ? "focus-controls" : "nav-" + m.key,
    badge: m.key === "tasks" && pending() ? String(pending()) : undefined })));
  const toggle = () => collapsed.set(!collapsed());
  const calendar = () => { planner.date.set(focus.today()); go("calendar"); };
  return <View testID="glass-workspace" onLayout={layout.onLayout} style={{ flex: 1, backgroundColor: "#171a36" }}>
    <If when={!props.contrast()}>
      <Image src={focus.scene().image} alt="" fadeDuration={0} objectFit="cover" shape="square"
        onStatusChange={state => loaded.set(state === "loaded")}
        style={{ position: "absolute", width: "100%", height: "100%" }} />
    </If>
    <If when={focus.state.ready() && readError()}>
      <View testID="storage-error" style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 18,
        backgroundColor: "#171132dc" }}>
        <Text style={{ color: white, fontSize: 16 }}>无法读取本地数据，原有内容已保留。</Text>
        <GlassButton tone="dark" label="重新读取" testID="storage-retry" onPress={() => void focus.state.reload()} />
      </View>
    </If>
    <If when={focus.state.ready() && prefs.ready() && !readError()}>
      <View style={{ flex: 1, flexDirection: "row", padding: narrow() ? 14 : 22, gap: narrow() ? 16 : 26,
        backgroundColor: props.contrast() ? token("background") : "transparent",
        backgroundImage: props.contrast() ? "none" : "linear-gradient(155deg, #0b0a3555, #0b0a3500 52%, #0b0a3555)" }}>
        <GlassSidebar tone="dark" testID="glass-nav" accessibilityLabel="主导航" value={router.current().name}
          material="frosted" settings={panelSettings(focus, true)} renderBackdrop={loaded() ? lens : undefined}
          items={nav()} onValueChange={go} compact={compact()}
          header={<View style={{ ...row, gap: 7, justifyContent: "center", paddingTop: 6, paddingLeft: compact() ? 0 : 4 }}>
            <If when={!collapsed() || narrow()}>
              <Svg src={logo} alt="Maomi Glass" style={{ width: 32, height: 32 }} />
            </If>
            <If when={!compact()}>
              <Text style={{ ...grow, color: white, fontWeight: "700", fontSize: 15, numberOfLines: 1 }}>Maomi Glass</Text>
            </If>
            <If when={!narrow()}>
              <GlassButton tone="dark" label={collapsed() ? "展开侧栏" : "收起侧栏"} testID="sidebar-toggle"
                iconOnly icon={icon("sidebar")} expanded={!collapsed()} variant="ghost" size="small" onPress={toggle} />
            </If>
          </View>}
          footer={<View style={{ gap: 12, paddingBottom: 5, alignItems: compact() ? "center" : "stretch" }}>
            <If when={focus.active() && router.current().name !== "home"}>
              <GlassButton tone="dark" testID="active-focus" label={focus.status() + "  " + focus.time()}
                icon={icon("home", 16)} iconOnly={compact()} onPress={home} />
            </If>
            <If when={!compact()}>
              <View style={{ padding: 10, gap: 7, borderTopWidth: 1, borderColor: line, paddingTop: 18 }}>
                <Text style={muted()}>今日专注</Text>
                <Text testID="today-total" style={{ fontSize: 20, fontWeight: "600", color: white }}>
                  {today() ? duration(today()) : "0 分钟"}
                </Text>
              </View>
            </If>
            <If when={router.current().name !== "calendar" && router.current().name !== "tasks"}>
              <GlassButton tone="dark" label="新建任务" icon={icon("add")} iconOnly={compact()}
                testID="quick-create" onPress={() => planner.create()} />
            </If>
          </View>} />
        <View style={{ ...grow, gap: 8 }}>
          <If when={!!focus.state.error() || !!prefs.error()}>
            <View style={{ ...row, padding: 8, borderRadius: 12, backgroundColor: "#4a2634" }}>
              <Text style={{ ...grow, fontSize: 13, color: white }}>
                {focus.state.error() ? "本地保存失败，请重试。" : "显示设置无法保存。"}
              </Text>
              <GlassButton tone="dark" label="重试" size="small" onPress={() => {
                if (focus.state.error()) void focus.state.flush();
                else prefs.retry();
              }} />
            </View>
          </If>
          <RouterView router={router} keepAlive transition="none" pages={{
            home: () => <FocusDesktop focus={focus} loaded={loaded()} calendar={calendar} tasks={() => go("tasks")} />,
            tasks: () => <Tasks planner={planner} />,
            calendar: () => <Schedule planner={planner} />,
            history: () => <History focus={focus} home={home} />,
            controls: () => <Controls focus={focus} back={home}
              dark={props.dark()} contrast={props.contrast()} reduced={props.reduced()}
              onDark={props.dark.set} onContrast={props.contrast.set} onReduced={props.reduced.set} />,
          }} />
        </View>
      </View>
      <ThemeProvider excludeKits={["liquid-glass"]}>
        <Editor planner={planner} />
      </ThemeProvider>
    </If>
  </View>;
}

function settings() {
  const dark = signal(colorScheme() === "dark");
  const contrast = signal(false);
  const reduced = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: contrast() ? "highContrast" : dark() ? "dark" : "light",
    density: "standard", motion: reduced() ? "reduced" : "normal",
  }));
  return { theme, dark, contrast, reduced };
}

mount(() => {
  const config = settings();
  return <ThemeProvider value={config.theme}>
    <GlassWorkspace>
      <WindowManagerProvider>
        <WindowAdapter id="main" title="Maomi Glass" restoreBounds
          defaultSize={{ width: 1080, height: 796 }} minSize={{ width: 560, height: 600 }}>
          <Workspace {...config} />
        </WindowAdapter>
      </WindowManagerProvider>
    </GlassWorkspace>
  </ThemeProvider>;
});
