import { cleanup, effect, Picker, signal, Text, token, untracked, View } from "nsh";
import { Button, Progress } from "maomi-ui";
import type { TerminalLogPane } from "../../cases/terminal-studio";
import { format, imported, sample } from "./Logs";

export function LogToolbar(props: { pane: TerminalLogPane }) {
  const pane = props.pane;
  const { id } = pane;
  const source = signal(sample(id));
  const position = signal(0);
  const alerts = signal(false);
  const running = signal(false);
  const fast = signal(false);
  const picking = signal(false);
  const error = signal("");
  let alive = true;
  cleanup(() => { alive = false; });
  const total = () => source().lines.length;
  const ended = () => position() >= total();
  const visibleCount = signal(0);
  pane.redraw = () => source().lines.slice(0, position()).map(row => format(row, alerts())).join("");
  pane.onClear = () => {
    running.set(false);
    position.set(0);
    visibleCount.set(0);
  };

  function advance(to: number) {
    const end = Math.min(to, total());
    const lines = source().lines.slice(position(), end).map(row => format(row, alerts())).filter(Boolean);
    if (lines.length) pane.write(lines.join(""));
    visibleCount.update(n => n + lines.length);
    position.set(end);
    if (ended()) running.set(false);
  }
  function seek(to: number) {
    pane.clear();
    position.set(0);
    visibleCount.set(0);
    advance(to);
  }
  function toggle() {
    if (ended()) seek(0);
    running.set(!running());
  }
  function replace(log: ReturnType<typeof sample>) {
    running.set(false);
    alerts.set(false);
    source.set(log);
    error.set("");
    seek(log.imported ? total() : 16);
  }
  async function open() {
    if (picking()) return;
    picking.set(true);
    try {
      const [item] = await Picker.pickFiles({
        filters: [{ name: "UTF-8 日志", extensions: ["txt", "log"] }], maxSize: 1024 * 1024,
      });
      if (!alive || !item) return;
      if (!item.file || !/\.(log|txt)$/i.test(item.name)) {
        error.set("请选择不超过 1 MB 的 .log 或 .txt 文件。");
        return;
      }
      const data = await item.file.arrayBuffer();
      if (alive) replace(imported(item.name, data));
    } catch { if (alive) error.set("请检查文件权限和 UTF-8 编码，并确认日志有内容。"); }
    finally { if (alive) picking.set(false); }
  }
  effect(() => {
    if (pane.ready()) untracked(() => advance(16));
  });
  effect(() => {
    if (!pane.ready() || !pane.visible() || !running() || picking()) return;
    const timer = setInterval(() => advance(position() + (fast() ? 8 : 1)), 200);
    cleanup(() => clearInterval(timer));
  });

  return <View style={{ gap: 10 }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
      <Text testID={"logs-source-" + id} style={{ flex: 1, fontWeight: "600", fontSize: 14, color: token("foreground"),
        numberOfLines: 1, textOverflow: "ellipsis-middle", minWidth: 78 }}>{source().name}</Text>
      <Button testID={"logs-open-" + id} label="打开日志" size="small" appearance="secondary" disabled={picking()} onPress={() => void open()} />
      <If when={source().imported}>
        <Button testID={"logs-reset-" + id} label="示例" size="small" appearance="subtle" disabled={picking()} onPress={() => replace(sample(id))} />
      </If>
      <Button testID={"logs-alerts-" + id} label={alerts() ? "显示全部" : "仅告警"} size="small"
        appearance="secondary" selected={alerts()} onPress={() => { alerts.set(!alerts()); seek(position()); }} />
      <Button testID={"logs-rate-" + id} label={fast() ? "8×" : "1×"} accessibilityLabel="切换回放速度" size="small"
        appearance="subtle" selected={fast()} onPress={() => fast.set(!fast())} />
      <Button testID={"logs-end-" + id} label="末尾" size="small" appearance="secondary" disabled={ended()}
        onPress={() => advance(total())} />
      <Button testID={"logs-play-" + id} label={running() ? "暂停" : ended() ? "重播" : "播放"}
        size="small" disabled={picking() || !pane.ready()} onPress={toggle} />
    </View>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
      <View style={{ flex: 1 }}><Progress size="small" value={position()} max={total()} /></View>
      <Text testID={"logs-points-" + id} style={{ fontSize: 12, color: token("muted-foreground") }}>
        {position() + " / " + total() + " 行" + (alerts() ? " · " + visibleCount() + " 条告警" : "")}
      </Text>
    </View>
    <If when={!!error()}><Text testID={"logs-error-" + id} accessibilityLiveRegion="polite"
      style={{ color: token("destructive"), fontSize: 13 }}>{error()}</Text></If>
  </View>;
}
