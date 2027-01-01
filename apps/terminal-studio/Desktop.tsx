import { Clipboard, colorScheme, Scroll, setColorScheme, signal, Text, token, View, type JSX, type ImageAsset } from "nsh";
import { Badge, Button, Svg } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import type { TerminalSize, TerminalTransport } from "maomi-ui-terminal";
import { TerminalStudio, type TerminalLogPane } from "../../cases/terminal-studio";

const launch = "node apps/terminal-studio/start.mjs";
const row = { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" } as const;
const night = [
  "#09212b", "#ff9797", "#7de6ac", "#ffd27d", "#80baff", "#dbacff", "#6cdcec", "#e2edf2",
  "#68898f", "#ffbaba", "#aeffcd", "#ffe09a", "#b9dafe", "#e4cfff", "#acf2ff", "#ffffff",
];
const day = [
  "#0e222b", "#bd2330", "#166848", "#875100", "#245bc4", "#78449d", "#09627c", "#e2edf2",
  "#52676c", "#a6242f", "#197249", "#8f5200", "#3866b8", "#994387", "#046676", "#ffffff",
];

export function Desktop(props: {
  icon: ImageAsset;
  create?: (size: TerminalSize) => TerminalTransport;
  logToolbar?: (pane: TerminalLogPane) => JSX.Element;
}) {
  const shell = !!props.create;
  const height = signal(780);
  const help = signal(false);
  const result = signal("");
  async function copyLaunch() {
    try {
      const state = await Clipboard.writeText(launch);
      result.set(state === "written" ? "命令已复制" : state === "requested" ? "已请求复制" : "请手动复制命令");
    } catch { result.set("请手动复制命令"); }
  }
  return <Window id="main" title={shell ? "Maomi Terminal · Shell" : "Maomi Terminal"} restoreBounds
    defaultSize={{ width: 1120, height: 780 }} minSize={{ width: 570, height: 540 }}>
    <View style={{ flex: 1, backgroundColor: token("background") }} onLayout={e => height.set(e.bounds.size.height)}>
      <View style={{ ...row, borderBottomWidth: 1, borderColor: token("border"), backgroundColor: token("card"),
        paddingHorizontal: 20, paddingVertical: 14 }}>
        <Svg src={props.icon} alt="" style={{ width: 35, height: 35 }} />
        <Text style={{ color: token("foreground"), fontWeight: "700", fontSize: 19 }}>Maomi Terminal</Text>
        <Badge label={shell ? "本机 PTY" : "日志回放"} variant="outlined" />
        <View style={{ flex: 1 }} />
        <If when={!shell}>
          <Button testID="logs-guide" appearance="secondary" size="small" label={help() ? "收起指南" : "如何启动 Shell"}
            onPress={() => help.set(!help())} />
        </If>
        <Button testID="logs-theme" label={colorScheme() === "dark" ? "浅色界面" : "深色界面"} appearance="subtle" size="small"
          onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
      </View>
      <Scroll style={{ flex: 1 }} contentStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 12 }}>
        <If when={help()}>
          <View style={{ padding: 14, gap: 9, backgroundColor: token("card"), borderRadius: 10 }}>
            <Text style={{ color: token("foreground"), fontSize: 14, lineHeight: 20 }}>
              当前为只读模式。在仓库根目录运行下面的命令，再点「启动 Shell」。需安装 Node.js、Cargo 和 NSH。
            </Text>
            <View style={row}>
              <View selectable><Text style={{ fontSize: 14, fontWeight: "600", color: token("primary") }}>{launch}</Text></View>
              <Button testID="logs-launch-copy" onPress={() => void copyLaunch()} label="复制命令" size="small" appearance="secondary" />
              <Text style={{ fontSize: 13, color: token("muted-foreground") }} accessibilityLiveRegion="polite">{result()}</Text>
            </View>
          </View>
        </If>
        <TerminalStudio create={props.create} logToolbar={props.logToolbar} ansi={dark => dark ? night : day}
          screenHeight={Math.max(230, height() - (shell ? 332 : 372))}
          logHint="本地只读回放，支持 1 MB 以内的 UTF-8 日志。切换会话自动暂停隐藏面板，查找时保留当前快照。" />
      </Scroll>
    </View>
  </Window>;
}
