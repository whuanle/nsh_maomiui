import * as css from "./Area.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Line, Area, Grid, Plot, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function AreaExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const useLow = signal(true);
  const days = [21, 26, 24, 29, 32, 28, 25].map((high, i) => ({
    high, low: [12, 15, 18, 17, 23, 17, 16][i],
  }));
  const levels = [20,44,30,32,41,37,26].map((part,i) => ({part,total:part+[11,13,29,20,34,19,22][i]}));
  return (
    <ExampleList testID="demo-Area">
      <ExampleCard title={["用上下边界绘制气温范围", "Fill the range between daily temperatures"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="area-base" checked={useLow()} onChange={useLow.set}
            label={t("以每日最低温为下边界", "Use the daily low as the baseline")} />
          <Plot testID="area-range" data={days} summary={t("一周气温，单位为摄氏度", "Weekly temperature in °C")}
            style={css.plot} yScale={{ type: "linear", domain: [0, 40] }}>
            <Grid ticks={4} class={css.grid} />
            <PlotAxis placement="left" format={v => v + "°"} ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => "6/" + (10 + i)} labelStyle={css.axis()} />
            <Area y1="high" y0={useLow() ? "low" : 0} curve="linear" class={css.band} />
          </Plot>
          <Text testID="area-caption" style={css.note()}>{useLow()
            ? t("色带的宽度表示每天的温差。", "The band shows each day’s temperature range.")
            : t("填充范围从 0°C 到每日最高温。", "The fill extends from 0°C to the daily high.")}</Text>
        </View>
        {props.footer?.("Area")}
      </ExampleCard>
      <ExampleCard title={["区间带叠加中线", "Center line over a range band"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="AreaMid" summary={t("区间带叠加中线", "Center line over a range band")} style={css.plot}
            data={days} yScale={{type:"linear",domain:[0,40]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Area y0="low" y1="high" curve="linear" class="fill-chart-2/25" />
            <Line y={d => (d.low+d.high)/2} curve="linear" class="stroke-chart-2 stroke-2" />
          </Plot>
        </View>
        {props.footer?.("AreaMid")}
      </ExampleCard>
      <ExampleCard title={["阶梯面积展示分时负载", "Step area for interval loads"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="AreaStep" summary={t("阶梯面积展示分时负载", "Step area for interval loads")} style={css.plot}
            data={days} yScale={{type:"linear",domain:[0,40]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Area y1="high" y0={0} curve="stepAfter" class={css.band} />
          </Plot>
        </View>
        {props.footer?.("AreaStep")}
      </ExampleCard>
      <ExampleCard title={["上下两层堆叠面积", "Stack two layers using cumulative bounds"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="AreaStack" summary={t("上下两层堆叠面积", "Stack two layers using cumulative bounds")} style={css.plot}
            data={levels} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Area y0={0} y1="part" class="fill-chart-1/60" />
            <Area y0="part" y1="total" class="fill-chart-2/60" />
          </Plot>
        </View>
        {props.footer?.("AreaStack")}
      </ExampleCard>
    </ExampleList>
  );
}
