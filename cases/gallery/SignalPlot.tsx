import * as css from "./SignalPlot.css.ts";
import { computed, signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { createSampleBuffer, SignalPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SignalPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const gap = signal(true);
  const samples = Array.from({ length: 61 }, (_, i) => ({
    time: i * 1000, value: i === 45 ? 96 : Math.round(48 + 14 * Math.sin(i / 4) + 7 * Math.sin(i)),
  }));
  const visible = () => gap() ? samples.filter(p => p.time <= 19000 || p.time >= 29000)
    .map(p => ({ ...p, breakBefore: p.time === 29000 })) : samples;
  const slow = samples.filter((_,i) => i % 4 === 0).map(s => ({...s,value:s.value*.6}));
  const windowed = computed(() => {
    const buffer = createSampleBuffer({capacity:8192});
    for (let i=0; i<8192; i++) buffer.push(i, i===3407 ? 112 : 45 + 12*Math.sin(i/300));
    return buffer.sample(260);
  });
  const start = Date.UTC(2026,5,18,3,25);
  return (
    <ExampleList testID="demo-SignalPlot">
      <ExampleCard title={["接收速率 · 断线与告警", "Receive rate · Gaps and alarms"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="signal-gap" label={t("模拟断线", "Simulate outage")} checked={gap()} onChange={gap.set} />
            <Text testID="signal-samples" style={css.readout()}>{t("采样点", "Samples")} · {visible().length}</Text>
          </View>
          <SignalPlot testID="signal-rate" data={visible()} range={{ from: 0, to: 60000 }} height={206}
            domain={[0, 110]} limits={[20, 80]} alarmTimes={[45000]} formatTime={ms => ms / 1000 + "s"}
            formatValue={v => v + " MB/s"} summary={t("第 45 秒达到 96 MB/s", "Peak of 96 MB/s at 45 seconds")} />
          <Text style={css.note()}>{t("上下限为 80 和 20 MB/s，竖线标记第 45 秒的超限读数。",
            "Limits are 20 and 80 MB/s. A vertical line marks the alarm at 45 seconds.")}</Text>
        </View>
        {props.footer?.("SignalPlot")}
      </ExampleCard>
      <ExampleCard title={["异步采样的双路信号", "Channels sampled at different rates"]}>
        {/* @demo */}
        <View style={css.sample}>
          <SignalPlot testID="SignalDual" summary={t("异步采样的双路信号", "Channels sampled at different rates")}
            data={samples} secondary={slow} range={{from:0,to:60000}} domain={[0,110]}
            formatTime={v => v/1000 + "s"} />
        </View>
        {props.footer?.("SignalDual")}
      </ExampleCard>
      <ExampleCard title={["环形缓冲区与峰谷采样", "Extrema from a rolling buffer"]}>
        {/* @demo */}
        <View style={css.sample}>
          <SignalPlot testID="SignalBuffer" summary={t("环形缓冲区与峰谷采样", "Extrema from a rolling buffer")}
            data={windowed()} range={{from:0,to:8191}} formatTime={t => t + " ms"}
            domain={[0,120]} alarmTimes={[3407]} />
        </View>
        {props.footer?.("SignalBuffer")}
      </ExampleCard>
      <ExampleCard title={["毫秒时间戳与本地时钟", "Millisecond timestamps and wall time"]}>
        {/* @demo */}
        <View style={css.sample}>
          <SignalPlot testID="SignalEpoch" summary={t("毫秒时间戳与本地时钟", "Millisecond timestamps and wall time")}
            data={samples.map(p => ({...p,time:p.time+start}))} range={{from:start,to:start+60000}}
            formatTime={time => new Date(time+8*3600000).toISOString().slice(11,19)} />
          <Text>UTC+8</Text>
        </View>
        {props.footer?.("SignalEpoch")}
      </ExampleCard>
    </ExampleList>
  );
}
