import * as css from "./Line.css.ts";
import { signal } from "nsh";
import { ToggleGroup, View, useI18n } from "maomi-ui";
import { movingAverage, Grid, Line, Plot, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function LineExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const curve = signal<"linear" | "natural" | "stepAfter">("linear");
  const levels = [36, 48, 32, 65, 72, 54, 80, 62].map(value => ({ value }));
  const amounts = [18,24,36,27,35,22,40].map((sales,i) => ({
    sales, cost: [12,14,19,23,20,17,18][i],
  }));
  const indexed = levels.map((d,x) => ({...d,x}));
  const avg = movingAverage(levels.map(d => d.value),3);
  return (
    <ExampleList testID="demo-Line">
      <ExampleCard title={["选择折线的连接方式", "Choose how the points connect"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ToggleGroup value={curve()} allowDeselect={false} onValueChange={mode => { if (mode) curve.set(mode); }}
            options={[
              { value: "linear", label: t("直线", "Linear"), testID: "curve-linear" },
              { value: "natural", label: t("平滑", "Smooth"), testID: "curve-natural" },
              { value: "stepAfter", label: t("阶梯", "Step"), testID: "curve-step" },
            ]} />
          <Plot testID="curve-levels" data={levels} summary={t("每小时的水位变化", "Hourly water level")}
            style={css.plot} yScale={{ type: "linear", domain: [0, 100] }}>
            <Grid ticks={4} class={css.grid} />
            <PlotAxis placement="left" ticks={4} format={n => n + "%"} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => i + 8 + "h"} labelStyle={css.axis()} />
            <Line y="value" curve={curve()} dot dotClass={css.dots} class={css.line} />
          </Plot>
        </View>
        {props.footer?.("Line")}
      </ExampleCard>
      <ExampleCard title={["双线对比 · 收入与成本", "Compare revenue and cost"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="compare-lines" data={amounts} style={css.plot} yScale={{ type: "linear", domain: [0,45] }}
            summary={t("实线表示收入，虚线表示成本", "Solid line for revenue, dashed line for cost")}>
            <Grid ticks={3} class={css.grid} />
            <PlotAxis placement="left" ticks={3} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => "6/" + (10+i)} labelStyle={css.axis()} />
            <Line y="sales" curve="linear" class={css.line} />
            <Line y="cost" curve="linear" class="stroke-chart-2 stroke-2" style={{ strokeDasharray: "5 4" }} />
          </Plot>
        </View>
        {props.footer?.("LineCompare")}
      </ExampleCard>
      <ExampleCard title={["实测与预测分段显示", "Separate measured and forecast lines"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="LineForecast" summary={t("实测与预测分段显示", "Separate measured and forecast lines")} style={css.plot}
            data={levels} xScale={{type:"linear",domain:[0,7]}} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" tickValues={[0,1,2,3,4,5,6,7]} format={i => String(i+1)} labelStyle={css.axis()} />

            <Line curve="linear" data={indexed.slice(0,5)} x="x" y="value" class={css.line} />
            <Line curve="linear" data={indexed.slice(4)} x="x" y="value" class="stroke-chart-3 stroke-2" style={{strokeDasharray:"5 3"}} />
          </Plot>
        </View>
        {props.footer?.("LineForecast")}
      </ExampleCard>
      <ExampleCard title={["原始折线叠加均线", "Overlay a rolling mean"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="LineAverage" summary={t("原始折线叠加均线", "Overlay a rolling mean")} style={css.plot}
            data={levels.map((d,i) => ({...d,mean:avg[i]}))} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Line y="value" curve="linear" class={css.line} />
            <Line y="mean" curve="linear" class="stroke-chart-3 stroke-2" />
          </Plot>
        </View>
        {props.footer?.("LineAverage")}
      </ExampleCard>
      <ExampleCard title={["非等距采样时刻", "Unevenly spaced measurements"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="LineEvents" summary={t("非等距采样时刻", "Unevenly spaced measurements")} style={css.plot}
            data={levels.map((d,i) => ({...d,minute:[0,2,5,12,20,21,24,30][i]}))} x="minute" xScale={{type:"linear",domain:[0,30]}} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" ticks={5} format={n => n+"m"} labelStyle={css.axis()} />
            <Line x="minute" y="value" curve="linear" dot dotClass={css.dots} class={css.line} />
          </Plot>
        </View>
        {props.footer?.("LineEvents")}
      </ExampleCard>
    </ExampleList>
  );
}
