import * as css from "./ViolinPlot.css.ts";
import { signal } from "nsh";
import { Switch, View, useI18n } from "maomi-ui";
import { boxSummary, BoxPlot, quantile, ViolinPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ViolinPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const smooth = signal(false);
  const quartiles = signal(true);
  const teams = [
    { key: "a", label: "A", samples: [8,9,10,11,11,12,12,13,13,15,17] },
    { key: "b", label: "B", samples: [6,7,7,8,9,15,16,16,16,17,18] },
    { key: "c", label: "C", samples: [9,10,10,11,12,12,12,12,13,14,19] },
  ];
  const team = signal<string | null>(null);
  return (
    <ExampleList testID="demo-ViolinPlot">
      <ExampleCard title={["比较三个班组的用时分布", "Compare cycle times across three teams"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="density-smooth" label={t("增大平滑带宽", "Increase bandwidth")} checked={smooth()} onChange={smooth.set} />
            <Switch testID="density-quartiles" label={t("显示四分位区间", "Show quartiles")} checked={quartiles()} onChange={quartiles.set} />
          </View>
          <ViolinPlot testID="team-density" data={teams} height={256} showQuartiles={quartiles()} bandwidth={smooth() ? 2 : .8}
            summary={t("单件加工分钟数，越宽表示越集中", "Cycle time in minutes. Wider sections have higher density.")} />
        </View>
        {props.footer?.("ViolinPlot")}
      </ExampleCard>
      <ExampleCard title={["比较单峰与双峰密度", "Single versus bimodal density"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ViolinPlot testID="ViolinModes" summary={t("比较单峰与双峰密度", "Single versus bimodal density")}
            bandwidth={.85} data={[
              {key:"A",label:"A",samples:[1,2,4,5,5,5,5,6,6,6,7,8,10]},
              {key:"B",label:"B",samples:[1,1,1,2,2,3,7,8,8,9,9,9,10]},
            ]} showQuartiles={false} />
        </View>
        {props.footer?.("ViolinModes")}
      </ExampleCard>
      <ExampleCard title={["按样本中位数排序", "Order distributions by median"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ViolinPlot testID="ViolinMedian" summary={t("按样本中位数排序", "Order distributions by median")}
            data={[...teams].sort((a,b) => quantile(a.samples,.5)! - quantile(b.samples,.5)!)}
            formatTooltip={(row,i) => row.label + " · P50 " + quantile(teams.find(s => s.key===row.key)!.samples,.5)} />
        </View>
        {props.footer?.("ViolinMedian")}
      </ExampleCard>
      <ExampleCard title={["小提琴图与箱线图共享游标", "Pair density with box summaries"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ViolinPlot testID="ViolinBox" summary={t("小提琴图与箱线图共享游标", "Pair density with box summaries")}
            height={156} data={teams} cursor={team()} onCursorChange={team.set} />
          <BoxPlot height={144} data={teams.map(d => ({...d,...boxSummary(d.samples)!}))}
            summary={t("相同样本的箱线图","Box summaries from the same data")} cursor={team()} onCursorChange={team.set} />
        </View>
        {props.footer?.("ViolinBox")}
      </ExampleCard>
    </ExampleList>
  );
}
