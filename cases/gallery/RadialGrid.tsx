import * as css from "./RadialGrid.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Plot, RadialGrid, RadialLine } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function RadialGridExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const circular = signal(false);
  const spokes = signal(true);
  const scores = [72, 87, 49, 64, 93, 68].map(score => ({ score }));
  return (
    <ExampleList testID="demo-RadialGrid">
      <ExampleCard title={["切换雷达图的网格和辐射线", "Change the radar rings and spokes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="radial-circles" label={t("圆形网格", "Circular rings")} checked={circular()} onChange={circular.set} />
            <Switch testID="radial-spokes" label={t("辐射线", "Spokes")} checked={spokes()} onChange={spokes.set} />
          </View>
          <Plot testID="radial-grid" data={scores} summary={t("六项评分与四层参考网格", "Six scores and four reference rings")}
            style={css.radial} yScale={{ type: "linear", domain: [0, 100] }}>
            <RadialGrid rings={[25, 50, 75, 100]} circular={circular()} spokes={spokes()} class={css.rings} />
            <RadialLine radius="score" closed dot dotClass={css.dots} class={css.line} />
          </Plot>
          <Text style={css.note()}>{t("网格由内向外分别为 25、50、75、100 分。", "Rings mark 25, 50, 75 and 100 points from the center.")}</Text>
        </View>
        {props.footer?.("RadialGrid")}
      </ExampleCard>
      <ExampleCard title={["强调及格线与目标环", "Pass and target rings"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="GridRing" summary={t("强调及格线与目标环", "Pass and target rings")} style={css.radial}
            data={scores} yScale={{type:"linear",domain:[0,100]}}>
            <RadialGrid rings={[30,60,100]} class={css.rings} />
            <RadialGrid rings={[80]} spokes={false} class="stroke-chart-3 stroke-2" />
            <RadialLine radius="score" closed class={css.line} />
          </Plot>
        </View>
        {props.footer?.("GridRing")}
      </ExampleCard>
      <ExampleCard title={["留出中心的径向坐标", "Radial grid with a center hole"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="GridHole" summary={t("留出中心的径向坐标", "Radial grid with a center hole")} style={css.radial}
            data={scores} yScale={{type:"linear",domain:[0,100]}}>
            <RadialGrid rings={[0,25,50,75,100]} innerRadius="32%" circular class={css.rings} />
            <RadialLine radius="score" innerRadius="32%" closed dot dotClass={css.dots} class={css.line} />
          </Plot>
        </View>
        {props.footer?.("GridHole")}
      </ExampleCard>
      <ExampleCard title={["限定径向网格的角度", "Restrict the angular range"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="GridSector" summary={t("限定径向网格的角度", "Restrict the angular range")} style={css.radial}
            data={scores} yScale={{type:"linear",domain:[0,100]}}>
            <RadialGrid startAngle={-2} endAngle={2} rings={[25,50,75,100]} class={css.rings} />
            <RadialLine startAngle={-2} endAngle={2} radius="score" closed={false} class={css.line} dot dotClass={css.dots} />
          </Plot>
        </View>
        {props.footer?.("GridSector")}
      </ExampleCard>
    </ExampleList>
  );
}
