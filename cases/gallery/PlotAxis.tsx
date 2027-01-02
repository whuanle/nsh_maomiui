import * as css from "./PlotAxis.css.ts";
import { signal } from "nsh";
import { Switch, View, useI18n } from "maomi-ui";
import { Grid, Line, Plot, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotAxisExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const right = signal(false);
  const hours = [45, 58, 64, 51, 78, 83, 72].map((usage, i) => ({ hour: i * 2 + 8, usage }));
  return (
    <ExampleList testID="demo-PlotAxis">
      <ExampleCard title={["为刻度添加单位并切换纵轴位置", "Format ticks and move the vertical axis"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="axis-right" label={t("纵轴靠右", "Right-hand axis")} checked={right()} onChange={right.set} />
          <Plot testID="axis-usage" data={hours} summary={t("每两小时的设备利用率", "Equipment utilization every two hours")}
            yScale={{ type: "linear", domain: [0, 100] }} style={css.plot}>
            <Grid y={[0, 25, 50, 75, 100]} class={css.grid} />
            <PlotAxis placement={right() ? "right" : "left"} tickValues={[0, 25, 50, 75, 100]}
              format={v => v + "%"} labelStyle={css.axis()} lineClass={css.vertical} />
            <PlotAxis placement="bottom" format={i => hours[i].hour + "h"} labelStyle={css.axis()} lineClass={css.horizontal} />
            <Line y="usage" class={css.line} dot dotClass={css.dots} />
          </Plot>
        </View>
        {props.footer?.("PlotAxis")}
      </ExampleCard>
      <ExampleCard title={["指定时段刻度", "Show selected time ticks"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="AxisSparse" summary={t("指定时段刻度", "Show selected time ticks")} style={css.plot}
            data={hours} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" tickValues={[0,3,6]} format={i => hours[i].hour+":00"} labelStyle={css.axis()} />
            <Line y="usage" dot class={css.line} dotClass={css.dots} />
          </Plot>
        </View>
        {props.footer?.("AxisSparse")}
      </ExampleCard>
      <ExampleCard title={["对齐左右两条纵轴", "Align left and right axes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="AxisDual" summary={t("对齐左右两条纵轴", "Align left and right axes")} style={css.plot}
            data={hours.map(d => ({...d,count:d.hour*6}))} yScale={{type:"linear",domain:[0,100]}} y2Scale={{type:"linear",domain:[0,160]}} alignTicks>
            <Grid y={[0,25,50,75,100]} class={css.grid} />
            <PlotAxis placement="left" tickValues={[0,25,50,75,100]} format={n => n+"%"} labelStyle={css.axis()} />
            <PlotAxis placement="right" scale="y2" tickValues={[0,40,80,120,160]} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => hours[i].hour + "h"} labelStyle={css.axis()} />
            <Line y="count" scale="y2" class="stroke-chart-3 stroke-2" />
            <Line y="usage" dot class={css.line} dotClass={css.dots} />
          </Plot>
        </View>
        {props.footer?.("AxisDual")}
      </ExampleCard>
      <ExampleCard title={["上方批次标签与下方时刻", "Batch labels above and time below"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="AxisTop" summary={t("上方批次标签与下方时刻", "Batch labels above and time below")} style={css.plot}
            data={hours} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="top" tickValues={[1,3,5]} format={i => "#"+(i+1)} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => hours[i].hour+"h"} labelStyle={css.axis()} />
            <Line y="usage" dot class={css.line} dotClass={css.dots} />
          </Plot>
        </View>
        {props.footer?.("AxisTop")}
      </ExampleCard>
    </ExampleList>
  );
}
