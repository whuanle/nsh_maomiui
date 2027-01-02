import * as css from "./TimeSeriesPlot.css.ts";
import { computed, signal } from "nsh";
import { Button, Switch, Text, View, useI18n } from "maomi-ui";
import { TimeSeriesPlot, createSeriesIndex, seriesWindow, type PlotRange } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TimeSeriesPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const million = computed(() => {
    const data = new Float64Array(1_000_000);
    for (let i=0; i<data.length; i++) data[i] = 45+18*Math.sin(i/14000)+4*Math.cos(i/770);
    data[734321] = 126;
    data[281234] = -28;
    data.fill(NaN,485000,510000);
    return createSeriesIndex(data);
  });
  const range = signal<PlotRange | null>(null);
  const cursor = signal<string | null>(null);
  const pressure = createSeriesIndex(Array.from({length:8192},(_,i) => 52+16*Math.sin(i/420)));
  const flow = createSeriesIndex(Array.from({length:8192},(_,i) => 30+12*Math.sin((i-512)/420)));
  const offline = signal(true);
  const packet = computed(() => createSeriesIndex(Array.from({length:240},(_,i) =>
    offline() && i>=90 && i<120 ? null : 24+5*Math.cos(i/18))));
  const clock = (i: number) => String(8+Math.floor(i/60)).padStart(2,"0") + ":" + String(i%60).padStart(2,"0");
  const values = createSeriesIndex(Array.from({length:4096},(_,i) => i === 1542 ? -32 : 6+4*Math.cos(i/64)));
  const window = signal(seriesWindow(values.length,81,1542));
  const reading = signal("1542");
  return (
    <ExampleList testID="demo-TimeSeriesPlot">
      <ExampleCard title={["百万点时序 · 定位单点峰值", "One million samples · Find a single spike"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TimeSeriesPlot testID="million" data={million()} height={268} summary={t("电流 · 按方向键读取原始采样","Current · Browse raw readings with arrow keys")}
            formatValue={v => String(+v.toFixed(3))+" mA"} />
          <Text style={css.note()}>{t("点击定位峰值放大到 734321 号采样附近。拖动框选后可进一步放大。","Find the peak at sample 734321, then drag to zoom in further.")}</Text>
        </View>
        {props.footer?.("TimeSeriesPlot")}
      </ExampleCard>
      <ExampleCard title={["压力与流量 · 共享窗口和光标", "Pressure and flow · Shared window and cursor"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TimeSeriesPlot data={pressure} testID="pressure-trace" summary={t("压力","Pressure")} range={range()} onRangeChange={range.set}
            cursor={cursor()} onCursorChange={cursor.set} formatValue={v => v.toFixed(2)+" kPa"} height={154} />
          <TimeSeriesPlot data={flow} testID="flow-trace" summary={t("流量","Flow")} range={range()} zoomable={false} color="#16A085"
            cursor={cursor()} onCursorChange={cursor.set} formatValue={v => v.toFixed(2)+" L/s"} height={154} />
        </View>
        {props.footer?.("TimeSeriesLinked")}
      </ExampleCard>
      <ExampleCard title={["断线重连 · 标出缺测区间", "Offline readings · Preserve gaps on reconnect"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("模拟离线 30 分钟","Simulate a 30-minute outage")} testID="time-offline" checked={offline()} onChange={offline.set} />
          <TimeSeriesPlot data={packet()} testID="time-gaps" summary={t("每分钟一条温度读数","One temperature reading per minute")}
            formatIndex={clock} formatValue={v => v.toFixed(1)+" °C"} showExtrema={false} />
        </View>
        {props.footer?.("TimeSeriesGaps")}
      </ExampleCard>
      <ExampleCard title={["定位负峰 · 选中原始读数", "Locate a trough and pin a raw sample"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TimeSeriesPlot data={values} testID="time-valley" summary={t("振动幅度","Vibration")} range={window()} onRangeChange={window.set}
            selected={reading()} onSelect={reading.set} />
          <Text style={css.note()}>{t("锁定样本","Pinned sample")} {reading()} · {values.valueAt(+reading())?.toFixed(3)}</Text>
          <Button label={t("回到最低点","Back to minimum")} size="small" onPress={() => {
            const i = values.summary().minIndex!;
            window.set(seriesWindow(values.length,81,i)); reading.set(String(i));
          }} />
        </View>
        {props.footer?.("TimeSeriesTrough")}
      </ExampleCard>
    </ExampleList>
  );
}
