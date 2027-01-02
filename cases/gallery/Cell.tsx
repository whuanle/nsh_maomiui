import * as css from "./Cell.css.ts";
import { signal, token } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Cell, Plot, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CellExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const labels = signal(true);
  const times = ["09h", "12h", "15h", "18h"];
  const dates = ["6/10", "6/11", "6/12", "6/13", "6/14", "6/15", "6/16"];
  const counts = [
    [22, 16, 12, 20, 18, 32, 42],
    [51, 44, 56, 48, 40, 61, 58],
    [24, 20, 27, 38, 31, 45, 39],
    [32, 29, 48, 42, 56, 66, 52],
  ];
  const cells = counts.flatMap((row, i) => row.map((visits, j) => ({ visits, time: times[i], date: dates[j] })));
  const band = { type: "band", paddingInner: 0.07, paddingOuter: 0.03 } as const;
  return (
    <ExampleList testID="demo-Cell">
      <ExampleCard title={["按日期和时段查看到店人数", "Visits by day and time"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="heat-labels" label={t("显示人数", "Show counts")} checked={labels()} onChange={labels.set} />
            <Text style={css.note()}>{t("颜色越深，到店人数越多。", "Darker cells represent more visitors.")}</Text>
          </View>
          <Plot testID="visit-heatmap" data={cells} summary={t("一周内四个时段的到店人数", "Weekly visits across four time slots")}
            style={css.plot} xScale={{ ...band, domain: dates }} yScale={{ ...band, domain: times }}
            colorScale={{ type: "sequential", domain: [0, 120], range: [token("muted"), token("chart-2")] }}>
            <Cell x="date" y="time" value="visits" cornerRadii={6} inactiveOpacity={0.7}
              label={labels() ? "visits" : null} labelClass={css.label} />
            <PlotAxis placement="left" format={i => times[i]} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => dates[i]} labelStyle={css.axis()} />
          </Plot>
        </View>
        {props.footer?.("Cell")}
      </ExampleCard>
      <ExampleCard title={["以零为中心的发散热力图", "Diverging heatmap around zero"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="HeatDelta" summary={t("以零为中心的发散热力图", "Diverging heatmap around zero")} style={css.plot}
            data={cells.map(d => ({...d,delta:d.visits-40}))} xScale={{...band,domain:dates}} yScale={{...band,domain:times}}
            colorScale={{type:"diverging",domain:[-60,60],pivot:0,range:[token("chart-1"),token("muted"),token("chart-4")]}}>
            <Cell x="date" y="time" value="delta" label="delta" labelClass={css.label} />
            <PlotAxis placement="left" format={i => times[i]} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => dates[i]} labelStyle={css.axis()} />
          </Plot>
        </View>
        {props.footer?.("HeatDelta")}
      </ExampleCard>
      <ExampleCard title={["交换行列查看日期与时段", "Transpose the day and time axes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="HeatTranspose" summary={t("交换行列查看日期与时段", "Transpose the day and time axes")} style={css.plot}
            data={cells} xScale={{...band,domain:times}} yScale={{...band,domain:dates}}
            colorScale={{type:"sequential",domain:[0,120],range:[token("muted"),token("chart-3")]}}>
            <Cell x="time" y="date" value="visits" cornerRadii={3} />
            <PlotAxis placement="left" format={i => dates[i]} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => times[i]} labelStyle={css.axis()} />
          </Plot>
        </View>
        {props.footer?.("HeatTranspose")}
      </ExampleCard>
      <ExampleCard title={["只显示高峰时段的数字", "Label only the busiest time slots"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="HeatAlert" summary={t("只显示高峰时段的数字", "Label only the busiest time slots")} style={css.plot}
            data={cells} xScale={{...band,domain:dates}} yScale={{...band,domain:times}}
            colorScale={{type:"sequential",domain:[0,120],range:[token("muted"),token("chart-1")]}}>
            <Cell x="date" y="time" value="visits" label={d => d.visits >= 55 ? String(d.visits) : ""} labelClass={css.label} />
            <PlotAxis placement="left" format={i => times[i]} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => dates[i]} labelStyle={css.axis()} />
          </Plot>
          <Text style={css.note()}>{t("标出访客数达到 55 人的时段。", "Labels mark intervals with at least 55 visitors.")}</Text>
        </View>
        {props.footer?.("HeatAlert")}
      </ExampleCard>
    </ExampleList>
  );
}
