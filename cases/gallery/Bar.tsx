import * as css from "./Bar.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Bar, Grid, Plot, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function BarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const stacked = signal(false);
  const batches = [28, 42, 56, 39, 48, 61].map((day, i) => ({
    line: "ABCDEF"[i], day, night: [21, 32, 24, 30, 38, 31][i],
  }));
  const sort = signal(true);
  const regions = () => [78,42,95,63,56].map((orders,i) => ({
    name: [t("华南","South"),t("西部","West"),t("华东","East"),t("华北","North"),t("中部","Central")][i], orders,
  }));
  const ranked = () => sort() ? regions().sort((a,b) => b.orders-a.orders) : regions();
  const temperatures = [26,24,29,32,28,27,26].map((high,i) => ({
    low: [14,13,19,16,21,19,17][i], high,
  }));
  return (
    <ExampleList testID="demo-Bar">
      <ExampleCard title={["分组柱形与堆叠柱形", "Grouped and stacked bars"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="bar-stack" label={t("堆叠显示", "Stack bars")} checked={stacked()} onChange={stacked.set} />
            <Text style={css.note()}>{t("每条产线的日班和夜班产量，单位为件", "Day and night shift output per line in units")}</Text>
          </View>
          <Plot testID="bar-shifts" data={batches} style={css.plot} summary={t("六条产线的两班产量", "Output across two shifts and six lines")}
            xScale={{ type: "band", paddingInner: 0.3, paddingOuter: 0.16 }} yScale={{ type: "linear", domain: [0, 100] }}>
            <Grid ticks={4} class={css.grid} />
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => batches[i].line} labelStyle={css.axis()} />
            <Bar value="day" stack={stacked() ? "total" : null} class={css.bar} cornerRadii={3} inactiveOpacity={0.55} />
            <Bar value="night" stack={stacked() ? "total" : null} class={css.night} cornerRadii={3} inactiveOpacity={0.55} />
          </Plot>
          <View style={css.row}>
            <Text style={css.dayKey()}>{t("■ 日班", "■ Day")}</Text>
            <Text style={css.nightKey()}>{t("■ 夜班", "■ Night")}</Text>
          </View>
        </View>
        {props.footer?.("Bar")}
      </ExampleCard>
      <ExampleCard title={["横向条形图 · 地区排行", "Horizontal bars · Regional ranking"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="bar-rank" label={t("订单量降序", "Rank by orders")} checked={sort()} onChange={sort.set} />
          <Plot testID="horizontal-orders" style={css.ranking} data={ranked()}
            yScale={{ type: "band", paddingInner: .32, paddingOuter: .14 }} xScale={{ type: "linear", domain: [0,110] }}
            summary={t("按地区比较订单数", "Orders by region")}>
            <PlotAxis placement="left" format={i => ranked()[i].name} labelStyle={css.axis()} />
            <Bar value="orders" label="orders" labelStyle={css.axis()} class={css.bar} cornerRadii={4} />
          </Plot>
        </View>
        {props.footer?.("BarHorizontal")}
      </ExampleCard>
      <ExampleCard title={["区间柱 · 每日最低和最高温度", "Range columns · Daily temperature extremes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot data={temperatures} style={css.plot} testID="bar-temperature" summary={t("一周温度范围","Daily temperature ranges")}
            xScale={{ type: "band", paddingInner: .48 }} yScale={{ type: "linear", domain: [10,35] }}>
            <Grid ticks={5} class={css.grid} />
            <PlotAxis placement="bottom" format={i => "6/" + (10+i)} labelStyle={css.axis()} />
            <PlotAxis placement="left" ticks={5} format={v => v + "°"} labelStyle={css.axis()} />
            <Bar base="low" value="high" cornerRadii={6} class={css.night} />
          </Plot>
        </View>
        {props.footer?.("BarRange")}
      </ExampleCard>
      <ExampleCard title={["正负方向的变化量", "Signed changes around zero"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="BarNegative" summary={t("正负方向的变化量", "Signed changes around zero")} style={css.plot}
            data={[14,-4,8,-11,17,9,-7].map(value => ({value}))} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} yScale={{type:"linear",domain:[-20,20]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Grid y={[0]} class="stroke-muted-foreground" />
            <Bar value="value" class={css.bar} cornerRadii={3} />
          </Plot>
        </View>
        {props.footer?.("BarNegative")}
      </ExampleCard>
      <ExampleCard title={["背景轨道与完成度", "Completion bars on background tracks"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="BarTrack" summary={t("背景轨道与完成度", "Completion bars on background tracks")} style={css.plot}
            data={batches} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => batches[i].line} labelStyle={css.axis()} />
            <Bar value="day" stack="progress" class={css.bar} />
            <Bar value={d => 100-d.day} stack="progress" class="fill-chart-1/20" />
          </Plot>
        </View>
        {props.footer?.("BarTrack")}
      </ExampleCard>
      <ExampleCard title={["柱形顶部数字与总量", "Show totals on columns"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="BarTotal" summary={t("柱形顶部数字与总量", "Show totals on columns")} style={css.plot}
            data={batches} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} yScale={{type:"linear",domain:[0,130]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => batches[i].line} labelStyle={css.axis()} />
            <Bar value={d => d.day+d.night} label={d => String(d.day+d.night)}
              labelClass="text-foreground" class={css.night} />
          </Plot>
        </View>
        {props.footer?.("BarTotal")}
      </ExampleCard>
    </ExampleList>
  );
}
