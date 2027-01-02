import * as css from "./Rule.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Dot, Grid, Plot, PlotAxis, Rule } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function RuleExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const fromZero = signal(false);
  const readings = [62, 71, 58, 82, 69, 76].map((high, i) => ({
    high, low: [39, 51, 34, 56, 41, 49][i],
  }));
  const estimates = [52,60,42,66,57].map((mean,i) => ({mean,error:[10,16,12,21,6][i]}));
  return (
    <ExampleList testID="demo-Rule">
      <ExampleCard title={["从起点到终点绘制区间", "Draw intervals from start to finish"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="rule-zero" label={t("从零开始", "Start at zero")} checked={fromZero()} onChange={fromZero.set} />
          <Plot testID="rule-extremes" data={readings} style={css.plot} summary={t("六个测站的湿度范围", "Humidity range across six stations")}
            xScale={{ type: "band" }} yScale={{ type: "linear", domain: [0, 100] }}>
            <Grid ticks={4} class={css.grid} />
            <PlotAxis placement="left" ticks={4} format={v => v + "%"} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => "ABCDEF"[i]} labelStyle={css.axis()} />
            <Rule base={fromZero() ? 0 : "low"} value="high" class={css.stem} inactiveOpacity={0.5} />
            <Dot value="high" r={6} class={css.tip} />
          </Plot>
          <Text testID="rule-caption" style={css.note()}>{fromZero()
            ? t("圆点表示最高湿度。", "Dots mark maximum humidity.")
            : t("线段连接每个测站的最低和最高湿度。", "Each line spans the minimum and maximum humidity at a station.")}</Text>
        </View>
        {props.footer?.("Rule")}
      </ExampleCard>
      <ExampleCard title={["双端点哑铃图", "Dumbbells with distinct endpoints"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="RulePair" summary={t("双端点哑铃图", "Dumbbells with distinct endpoints")} style={css.plot}
            data={readings} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Rule base="low" value="high" class={css.stem} />
            <Dot value="low" r={6} class="fill-chart-3" />
            <Dot value="high" r={6} class={css.tip} />
          </Plot>
        </View>
        {props.footer?.("RulePair")}
      </ExampleCard>
      <ExampleCard title={["与固定目标的偏差", "Deviation from a fixed target"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="RuleTarget" summary={t("与固定目标的偏差", "Deviation from a fixed target")} style={css.plot}
            data={readings} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Grid y={[70]} class="stroke-chart-3" />
            <Rule base={70} value="high" class={css.stem} />
            <Dot value="high" r={5} class={css.tip} />
          </Plot>
        </View>
        {props.footer?.("RuleTarget")}
      </ExampleCard>
      <ExampleCard title={["误差棒与样本均值", "Error bars and sample means"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="RuleMean" summary={t("误差棒与样本均值", "Error bars and sample means")} style={css.plot}
            data={estimates} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} yScale={{type:"linear",domain:[0,100]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => String(i+1)} labelStyle={css.axis()} />
            <Rule base={d => d.mean-d.error} value={d => d.mean+d.error} class={css.stem} />
            <Dot value="mean" r={4} class={css.tip} />
          </Plot>
        </View>
        {props.footer?.("RuleMean")}
      </ExampleCard>
    </ExampleList>
  );
}
