import * as css from "./PlotLabel.css.ts";
import { signal } from "nsh";
import { Switch, View, useI18n } from "maomi-ui";
import { Grid, Line, Plot, PlotAxis, PlotLabel } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotLabelExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const both = signal(true);
  const values = [42, 61, 83, 56, 38, 22, 51];
  const high = Math.max(...values);
  const low = Math.min(...values);
  return (
    <ExampleList testID="demo-PlotLabel">
      <ExampleCard title={["把峰值和谷值标在折线上", "Annotate a peak and a low"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="label-low" label={t("同时标注最低值", "Also label the low")} checked={both()} onChange={both.set} />
          <Plot testID="annotated-line" data={values.map(value => ({ value }))} summary={t("访客数最高 83，最低 22", "Visitor counts peak at 83 and fall to 22")}
            yScale={{ type: "linear", domain: [0, 100] }} style={css.plot}>
            <Grid ticks={4} class={css.grid} />
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => i + 9 + "h"} labelStyle={css.axis()} />
            <Line y="value" class={css.line} dot dotClass={css.dots} />
            <PlotLabel class={css.label} texts={[
              { x: values.indexOf(high), y: high + 14, align: "center", text: t("峰值 ", "Peak ") + high },
              { x: values.indexOf(low), y: low - 4, align: "center", text: both() ? t("谷值 ", "Low ") + low : "" },
            ]} />
          </Plot>
        </View>
        {props.footer?.("PlotLabel")}
      </ExampleCard>
      <ExampleCard title={["为每个数据点添加值标签", "Numeric labels at each point"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="LabelEvery" summary={t("为每个数据点添加值标签", "Numeric labels at each point")} style={css.plot}
            data={values.map(value => ({value}))} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <Line y="value" curve="linear" class={css.line} />
            <PlotLabel class={css.label} texts={values.map((v,i) => ({
              x:i,y:v+15,text:String(v),align:"center" as const,
            }))} />
          </Plot>
        </View>
        {props.footer?.("LabelEvery")}
      </ExampleCard>
      <ExampleCard title={["仅标注超出限值的读数", "Label readings over a threshold"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="LabelAlert" summary={t("仅标注超出限值的读数", "Label readings over a threshold")} style={css.plot}
            data={values.map(value => ({value}))} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <Line y="value" curve="linear" class={css.line} />
            <Grid y={[55]} class="stroke-chart-4" />
            <PlotLabel class={css.label} texts={values.flatMap((v,i) => v>55 ?
              [{x:i,y:v+15,text:"+"+(v-55),align:"center" as const}] : [])} />
          </Plot>
        </View>
        {props.footer?.("LabelAlert")}
      </ExampleCard>
      <ExampleCard title={["用文字标记活动时间", "Mark a campaign event on the timeline"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="LabelEvent" summary={t("用文字标记活动时间", "Mark a campaign event on the timeline")} style={css.plot}
            data={values.map(value => ({value}))} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Line y="value" curve="linear" class={css.line} />
            <Grid x={[3]} class="stroke-chart-3" />
            <PlotLabel class={css.label} texts={[{x:3,y:90,align:"center",text:t("活动开始","Launch")}]} />
          </Plot>
        </View>
        {props.footer?.("LabelEvent")}
      </ExampleCard>
    </ExampleList>
  );
}
