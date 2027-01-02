import { cleanup, colorScheme, keymap, mount, Scroll, signal, Text, token, View } from "nsh";
import { currentWindow, isAvailable } from "nsh/desktop";
import { createThemeEnvironment, Svg, ThemeProvider, Toggle, useLayoutWidth } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { PlotExplorer } from "../../cases/plot-explorer";
import { Monitor } from "../../cases/plot-studio";
import { PlotWall } from "../../cases/plot-wall";
import { Design } from "./Design";
import type { PlotConfig } from "maomi-ui-plot";
import { Energy } from "./Energy";
import { energyReport } from "./readings";
import { Icon, Tool } from "./Icons";
import logo from "./icon.svg?url";

const tabs = [
  ["energy", "能源总览"], ["factory", "生产分析"], ["monitor", "设备监控"], ["wall", "网关大屏"], ["design", "图表设计"],
] as const;

function Workspace() {
  const window = isAvailable ? currentWindow() : null;
  const full = () => window?.state()?.mode === "fullScreen";
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 1010;
  const dark = signal(colorScheme() === "dark");
  const contrast = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: contrast() ? "highContrast" : dark() ? "dark" : "light", density: "standard", motion: "normal",
  }));
  const selected = signal<typeof tabs[number][0]>("energy");
  const report = energyReport();
  const draft = signal<PlotConfig | null>(null);
  cleanup(keymap.bind(Object.fromEntries(tabs.map(([key], i) => ["mod+" + (i + 1), () => selected.set(key)])),
    { when: "notEditing" }));
  return <ThemeProvider value={theme}>
    <View onLayout={layout.onLayout} style={{ flex: 1, backgroundColor: token("background") }}>
      <View style={{ flexDirection: "row", alignItems: "center", borderColor: token("border"), borderBottomWidth: 1,
        backgroundColor: token("card"), minHeight: 62, gap: narrow() ? 6 : 12, paddingHorizontal: narrow() ? 10 : 24 }}>
        <Svg src={logo} alt="" fadeDuration={0} style={{ width: 34, height: 34 }} />
        <If when={!narrow()}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: token("foreground"), marginRight: 18 }}>Maomi Insights</Text>
        </If>
        {tabs.map(([key, title]) =>
          <Toggle label={layout.width() < 660 ? key === "design" ? "设计" : title.slice(0,2) : title} accessibilityLabel={title} testID={"tab-" + key} variant="filled" pressed={selected() === key}
            icon={layout.width() >= 780 ? <Icon name={key} color={token(selected() === key ? "primary" : "muted-foreground")} /> : undefined}
            onPressedChange={() => selected.set(key)} />)}
        <View style={{ flex: 1 }} />
        <If when={!narrow()}>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>本地模拟数据</Text>
          <View style={{ width: 1, height: 18, backgroundColor: token("border") }} />
        </If>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
          <Tool id="scheme" icon={dark() ? "sun" : "moon"} label={dark() ? "浅色模式" : "深色模式"}
            action={() => { contrast.set(false); dark.set(!dark()); }} />
          <Tool id="contrast" icon="contrast" label={contrast() ? "退出高对比度" : "高对比度"} action={() => contrast.set(!contrast())} />
          {window ? <Tool id="fullscreen" icon={full() ? "collapse" : "expand"} label={full() ? "退出全屏" : "全屏"}
            action={() => window.setMode(full() ? "normal" : "fullScreen")} /> : null}
        </View>
      </View>
      <Each of={[selected()]} key={key => key}>{page =>
        <Scroll style={{ flex: 1 }} testID="insights-scroll" contentStyle={{ paddingHorizontal: narrow() ? 12 : 24, paddingVertical: 16 }}>
          {page() === "energy" ? <Energy report={report} />
            : page() === "factory" ? <PlotExplorer />
            : page() === "monitor" ? <Monitor /> : page() === "wall" ? <PlotWall />
            : <Design report={report} draft={draft()} onChange={draft.set} />}
        </Scroll>}
      </Each>
    </View>
  </ThemeProvider>;
}

mount(() => <Window id="main" title="Maomi Insights" restoreBounds defaultSize={{ width: 1180, height: 868 }}
  minSize={{ width: 560, height: 490 }}>
  <Workspace />
</Window>);
