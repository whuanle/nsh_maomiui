import * as css from "./RadialLine.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Plot, RadialGrid, RadialLine } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function RadialLineExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const compare = signal(true);
  const active = signal<number | null>(null);
  const ratings = [92, 71, 86, 68, 94, 75].map(score => ({ score, target: 80 }));
  const names = () => i18n.locale().startsWith("zh")
    ? ["响应", "配送", "包装", "售后", "质量", "价格"]
    : ["Response", "Delivery", "Packaging", "Support", "Quality", "Price"];
  const units = [[4,5],[8,10],[36,60],[200,250],[75,100]];
  return (
    <ExampleList testID="demo-RadialLine">
      <ExampleCard title={["对比六项服务评分与目标", "Compare six service scores to target"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="radar-target" label={t("显示 80 分目标线", "Show 80-point target")}
            checked={compare()} onChange={compare.set} />
          <Plot testID="service-radar" data={ratings} style={css.radial} yScale={{ type: "linear", domain: [0, 100] }}
            summary={t("服务评分，从顶部顺时针排列", "Service ratings clockwise from the top")}
            onHoverChange={({ index }) => active.set(index)}>
            <RadialGrid rings={[25, 50, 75, 100]} spokes class={css.grid} />
            {compare() ? <RadialLine radius="target" closed class={css.target} style={css.dash} /> : null}
            <RadialLine radius="score" dot closed dotClass={css.dots} class={css.radar} />
          </Plot>
          <Text testID="radar-rating" style={css.note()}>{active() === null
            ? t("从顶部顺时针排列 · ", "Clockwise from top · ") + names().join(" / ")
            : names()[active()!] + " · " + ratings[active()!].score + " / 100"}</Text>
        </View>
        {props.footer?.("RadialLine")}
      </ExampleCard>
      <ExampleCard title={["两组评分重叠比较", "Compare two score profiles"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="RadarCompare" summary={t("两组评分重叠比较", "Compare two score profiles")} style={css.radial}
            data={ratings.map((d,i) => ({...d,b: [65,91,70,87,62,77][i]}))} yScale={{type:"linear",domain:[0,100]}}>
            <RadialGrid rings={[25,50,75,100]} class={css.grid} />
            <RadialLine radius="score" closed class={css.radar} />
            <RadialLine radius="b" closed class={css.target} style={css.dash} />
          </Plot>
        </View>
        {props.footer?.("RadarCompare")}
      </ExampleCard>
      <ExampleCard title={["不同量纲归一化到百分制", "Normalize different units to a 100-point scale"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="RadarMetrics" summary={t("不同量纲归一化到百分制", "Normalize different units to a 100-point scale")} style={css.radial}
            data={units.map(([n,max]) => ({score:n/max*100}))} yScale={{type:"linear",domain:[0,100]}}>
            <RadialGrid circular rings={[25,50,75,100]} class={css.grid} />
            <RadialLine radius="score" closed dot dotClass={css.dots} class={css.radar} />
          </Plot>
        </View>
        {props.footer?.("RadarMetrics")}
      </ExampleCard>
      <ExampleCard title={["开放式径向折线", "Open radial profile"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="RadarOpen" summary={t("开放式径向折线", "Open radial profile")} style={css.radial}
            data={ratings} yScale={{type:"linear",domain:[0,100]}}>
            <RadialGrid rings={[50,100]} startAngle={-.75*Math.PI} endAngle={.75*Math.PI} class={css.grid} />
            <RadialLine radius="score" startAngle={-.75*Math.PI} endAngle={.75*Math.PI} closed={false}
              dot dotClass={css.dots} class="stroke-chart-1 stroke-2" />
          </Plot>
        </View>
        {props.footer?.("RadarOpen")}
      </ExampleCard>
    </ExampleList>
  );
}
