import { Clipboard, colorScheme, Scroll, setColorScheme, signal, Text, token, View, type JSX, type ImageAsset } from "nsh";
import { Badge, Button, Dialog, Svg } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { TerminalStudio, type TerminalLogPane } from "../../cases/terminal-studio";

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
  logToolbar: (pane: TerminalLogPane) => JSX.Element;
}) {
  const launch = "node apps/terminal-studio/start.mjs";
  const guide = signal(false);
  const copied = signal("");
  async function copy() {
    try {
      const result = await Clipboard.writeText(launch);
      copied.set(result === "written" ? "已复制" : result === "requested" ? "已请求复制" : "请手动复制");
    } catch { copied.set("请手动复制"); }
  }
  const height = signal(780);
  const help = signal(false);
  return <Window id="main" title="Maomi Terminal" restoreBounds
    defaultSize={{ width: 1120, height: 780 }} minSize={{ width: 570, height: 540 }}>
    <View style={{ flex: 1, backgroundColor: token("background") }} onLayout={e => height.set(e.bounds.size.height)}>
      <View style={{ ...row, borderBottomWidth: 1, borderColor: token("border"), backgroundColor: token("card"),
        paddingHorizontal: 20, paddingVertical: 14 }}>
        <Svg src={props.icon} alt="" style={{ width: 35, height: 35 }} />
        <Text style={{ color: token("foreground"), fontWeight: "700", fontSize: 19 }}>Maomi Terminal</Text>
        <Badge label="日志回放" variant="outlined" />
        <View style={{ flex: 1 }} />
        <Button testID="logs-shell" size="small" label="本地终端与 SSH" onPress={() => { copied.set(""); guide.set(true); }} />
        <Button testID="logs-guide" appearance="secondary" size="small" label={help() ? "收起帮助" : "回放帮助"}
          onPress={() => help.set(!help())} />
        <Button testID="logs-theme" label={colorScheme() === "dark" ? "浅色界面" : "深色界面"} appearance="subtle" size="small"
          onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
      </View>
      <Scroll style={{ flex: 1 }} contentStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 12 }}>
        <If when={help()}>
          <View style={{ padding: 14, gap: 9, backgroundColor: token("card"), borderRadius: 10 }}>
            <Text testID="logs-help" style={{ color: token("foreground"), fontSize: 14, lineHeight: 20 }}>
              点「播放」逐行查看日志，点「仅告警」筛选警告和错误。要对照两份日志，点「并排」后分别打开文件。
            </Text>
          </View>
        </If>
        <TerminalStudio logToolbar={props.logToolbar} ansi={dark => dark ? night : day}
          screenHeight={Math.max(230, height() - 372)}
          logHint="本地只读回放，支持 1 MB 以内的 UTF-8 日志。切换会话自动暂停隐藏面板，查找时保留当前快照。" />
      </Scroll>
      <Dialog testID="logs-shell-guide" open={guide()} title="本地终端与 SSH" onCancel={() => guide.set(false)}
        description="日志窗口只读。请另外打开 Maomi Terminal Shell，或安装 NSH、Node.js 和 Rust 后，在源码根目录运行以下命令。">
        <View selectable style={{ backgroundColor: token("muted"), padding: 10, borderRadius: 6 }}>
          <Text style={{ fontSize: 13, color: token("foreground") }}>{launch}</Text>
        </View>
        <View style={row}>
          <Button testID="logs-copy-launch" size="small" label={copied() || "复制启动命令"} onPress={() => void copy()} />
          <Button testID="logs-close-guide" size="small" label="返回日志" appearance="secondary" onPress={() => guide.set(false)} />
        </View>
      </Dialog>
    </View>
  </Window>;
}
