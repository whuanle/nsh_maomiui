import { token } from "nsh";
import { Button, Scroll, Text, View } from "maomi-ui";
import { Area, Line, Plot, PlotAxis } from "maomi-ui-plot";
import { AttachmentTray, SourceList, ToolCallCard } from "maomi-ui-chat";
import type { Task } from "maomi-ui-chat/ai";
import { average, peak, period, samples, toolNames, total, type Dashboard, type Range } from "./dashboard";
import { Icon, ToolButton } from "./Icons";
import type { Room } from "./workspace";
import { questions } from "./services";

export function Result(p: { task: Task; inspect: (range: Range) => void }) {
  const metrics = () => p.task.receipts.findLast(r => r.call.name === "read_metrics" && r.result.ok);
  const edits = () => p.task.receipts.filter(r => r.effect === "draft");
  const range = () => metrics()?.result.window === "7d" ? "7d" : "12h";
  const exceeded = () => {
    const list = metrics()?.result.exceeded;
    return Array.isArray(list) ? list.join("   ·   ") : "";
  };
  return (
    <View class="gap-1">
      {edits().map(r => (
        <ToolCallCard name={toolNames[r.call.name]} failed={!r.result.ok}
          status={(r.result.ok ? "草稿 v" + r.after : "未修改")} />
      ))}
      {exceeded() ? <Text testID="exceeded" variant="caption" style={{ color: token("chart-4") }}>
        {"样本超标（>1%）   " + exceeded()}
      </Text> : null}
      {metrics() ? (
        <SourceList sources={[{
          id: range(), title: "API 服务监控", location: period(range()) + " · 草稿 v" + metrics()?.after,
        }]} onOpen={() => p.inspect(range())} />
      ) : null}
    </View>
  );
}

function Trend(p: { range: Range }) {
  const values = () => samples[p.range];
  const high = () => peak(p.range);
  return (
    <View class="gap-3 rounded-xl bg-card border border-border p-4" testID="chart">
      <Text variant="subtitle" class="font-semibold" color="default">{period(p.range) + "错误率趋势"}</Text>
      <Text variant="caption" class="text-muted-foreground">{high().label + "  峰值 " + high().rate.toFixed(2) + "%"}</Text>
      <Plot data={values().map((point, i) => ({ time: i, rate: point.rate }))} x="time" y="rate"
        xScale={{ type: "band" }} style={{ height: 116, marginLeft: 36, marginBottom: 20 }}
        summary={period(p.range) + "错误率峰值 " + high().rate + "%"}>
        <PlotAxis placement="bottom" labelClass="text-muted-foreground text-xs"
          format={i => p.range === "7d" ? String(25 + i) : i % 2 === 0 ? i + 8 + "h" : ""} />
        <PlotAxis placement="left" ticks={3} labelClass="text-muted-foreground text-xs" format={v => v.toFixed(1) + "%"} />
        <Area curve="linear" backgroundClass="bg-linear-to-b from-chart-1/30 to-transparent" />
        <Line curve="linear" class="stroke-chart-1" />
      </Plot>
    </View>
  );
}

export function Inspector(p: {
  room: Room; board: Dashboard; range: Range; setRange: (v: Range) => void;
  close: () => void; ask: (text: string) => void; narrow: boolean;
}) {
  const files = () => p.room.view.composer().files();
  const disabled = () => p.room.archived() || p.room.view.busy() || p.room.view.editing() || files().length > 0;
  return (
    <View class="bg-background border-l border-border" style={p.narrow ? { flex: 1 } : { width: 326 }}>
      <View class="flex-row items-center gap-2 px-4" style={{ height: 60 }}>
        <Icon name="chart" color={token("primary")} />
        <Text color="default" class="font-semibold flex-1" variant="subtitle">API 服务监控</Text>
        <ToolButton id="close-board" icon="close" label="关闭工作区" press={p.close} />
      </View>
      <Scroll style={{ flex: 1 }}>
        <View class="px-4 pb-6 gap-4">
          <View class="flex-row justify-between">
            <Text class="text-muted-foreground" variant="caption">本地样本  /  12 月 31 日</Text>
            <Text color="primary" variant="caption" testID="revision">{"草稿 v" + p.board.version()}</Text>
          </View>
          <View class="flex-row gap-2">
            {["请求量", "平均错误率"].map((name, i) => (
              <View class="flex-1 bg-card rounded-xl border border-border p-3 gap-1">
                <Text variant="caption" class="text-muted-foreground">{name + " · 12h"}</Text>
                <Text color="default" variant="heading" class="font-semibold">
                  {i === 0 ? String(total).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : average}
                </Text>
              </View>
            ))}
          </View>
          {p.board.trend() ? <Trend range={p.board.trend()!} /> : null}
          <Button testID="board-action" size="small" appearance="secondary" disabled={disabled()}
            iconStart={<Icon name={p.board.trend() ? "undo" : "chart"} size={16} />}
            label={p.board.trend() ? "撤销上次修改" : "添加七天错误率趋势图"}
            onPress={() => p.ask(p.board.trend() ? questions.undo : questions.trend)} />
          <View class="flex-row items-center gap-1">
            <Text variant="body" color="default" class="font-semibold flex-1">错误率样本</Text>
            {(["12h", "7d"] as const).map(key => (
              <Button label={key === "12h" ? "12 小时" : "七天"} size="small"
                appearance={key === p.range ? "secondary" : "subtle"} onPress={() => p.setRange(key)} />
            ))}
          </View>
          <View class="gap-2">
            {samples[p.range].map(point => (
              <View class="flex-row gap-2 items-center">
                <Text variant="caption" class="text-muted-foreground" style={{ width: 43 }}>{point.label}</Text>
                <View class="flex-1 rounded-full bg-border" style={{ height: 5 }}>
                  <View class="rounded-full" style={{ height: 5, width: (100 * point.rate / peak(p.range).rate + "%") as `${number}%`,
                    backgroundColor: token(point.rate > 1 ? "chart-2" : "chart-1") }} />
                </View>
                <Text variant="caption" color="default" style={{ width: 48, textAlign: "right" }}>{point.rate.toFixed(2) + "%"}</Text>
              </View>
            ))}
          </View>
          <Text variant="caption" class="text-muted-foreground">橙色表示错误率超过 1% 的样本。</Text>
          {files().length ? (
            <View class="gap-2">
              <Text variant="body" color="default" class="font-semibold">待发送的附件</Text>
              <AttachmentTray items={files().map(f => ({ id: f.key, label: f.name, state: f.state,
                hint: f.state === "ready" ? "已就绪" : f.state === "failed" ? "失败" : f.percent + "%" }))}
                onRemove={id => p.room.view.composer().remove(id)} />
            </View>
          ) : null}
        </View>
      </Scroll>
    </View>
  );
}
