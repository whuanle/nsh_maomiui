import * as css from "./PlotGrid.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Grid as PlotGrid, Line, Plot, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotGridExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const dense = signal(false);
  const ticks = () => dense() ? [0, 10, 20, 30, 40, 50, 60, 70, 80] : [0, 20, 40, 60, 80];
  const data = [34, 48, 35, 53, 72, 49, 63, 41].map(value => ({ value }));
  const recent = signal(false);
  const shown = () => recent() ? data.slice(-4) : data;
  const mean = () => shown().reduce((s,r) => s+r.value,0)/shown().length;
  return (
    <ExampleList testID="demo-PlotGrid">
      <ExampleCard title={["网格密度与阈值参考线", "Grid spacing and a threshold line"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="grid-density" label={t("加密网格", "Finer grid")} checked={dense()} onChange={dense.set} />
            <Text testID="grid-interval" style={css.readout()}>{t("刻度间隔", "Tick interval")} · {dense() ? 10 : 20} ms</Text>
          </View>
          <Plot testID="latency-grid" summary={t("八次请求的延迟，虚线标出 60 毫秒", "Request latency with a 60 ms threshold")}
            data={data} style={css.plot} yScale={{ type: "linear", domain: [0, 80] }}>
            <PlotGrid y={ticks()} class={css.grid} />
            <PlotGrid y={[60]} style={css.threshold} class={css.limit} />
            <PlotAxis placement="left" tickValues={ticks()} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => "#" + (i + 1)} labelStyle={css.axis()} />
            <Line y="value" curve="linear" class={css.line} dot dotClass={css.dots} />
          </Plot>
          <Text style={css.note()}>{t("虚线表示延迟上限 60 ms。", "The dashed line marks the 60 ms latency limit.")}</Text>
        </View>
        {props.footer?.("PlotGrid")}
      </ExampleCard>
      <ExampleCard title={["纵向参考网格", "Vertical guides for selected samples"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="GridX" summary={t("纵向参考网格", "Vertical guides for selected samples")} style={css.plot}
            data={data} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <PlotGrid x={[1,3,5]} class={css.limit} style={css.threshold} />
            <Line y="value" curve="linear" class={css.line} />
          </Plot>
        </View>
        {props.footer?.("GridX")}
      </ExampleCard>
      <ExampleCard title={["标出上下控制限", "Upper and lower control limits"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="GridLimits" summary={t("标出上下控制限", "Upper and lower control limits")} style={css.plot}
            data={data} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotGrid y={[30,70]} class={css.limit} style={css.threshold} />
            <PlotAxis placement="bottom" format={i => "T"+i} labelStyle={css.axis()} />
            <Line y="value" curve="linear" class={css.line} />
          </Plot>
        </View>
        {props.footer?.("GridLimits")}
      </ExampleCard>
      <ExampleCard title={["用实时平均值定位参考线", "Recompute the mean guide after filtering"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch checked={recent()} onChange={recent.set} label={t("最近四次","Last four samples")} />
          <Plot testID="GridMean" summary={t("用实时平均值定位参考线", "Recompute the mean guide after filtering")} style={css.plot}
            data={shown()} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotGrid ticks={4} class={css.grid} />
            <PlotGrid y={[mean()]} class={css.limit} />
            <Line y="value" curve="linear" class={css.line} />
          </Plot>
          <Text>μ · {mean()} ms</Text>
        </View>
        {props.footer?.("GridMean")}
      </ExampleCard>
    </ExampleList>
  );
}
