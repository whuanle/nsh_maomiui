import * as css from "./RadialBarPlot.css.ts";
import { signal } from "nsh";
import { Text, Switch, View, useI18n } from "maomi-ui";
import { RadialBarPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function RadialBarPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const boost = signal(false);
  const tasks = () => [84,70,55,boost() ? 90 : 32].map((value,i) => ({
    value, key: String(i), label: t("任务 ", "Task ") + "ABCD"[i] + " (%)",
  }));
  const targets = [52,90,63].map((done,i) => ({key:String(i),label:"ABC"[i],done,goal:[80,100,140][i]}));
  const job = signal("0");
  const jobs = [21,36,14].map((value,i) => ({key:String(i),label:"ABC"[i],value}));
  return (
    <ExampleList testID="demo-RadialBarPlot">
      <ExampleCard title={["比较多项任务的完成率", "Track completion across projects"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="ring-boost" label={t("更新任务 D", "Update task D")} checked={boost()} onChange={boost.set} />
          <RadialBarPlot testID="project-rings" data={tasks()} max={100} height={246} selected="3"
            summary={t("由外向内显示四项任务的完成百分比", "Project completion from the outer to the inner ring")}
            formatTooltip={(row,i) => row.label + " · " + tasks()[i].value + "%"} />
        </View>
        {props.footer?.("RadialBarPlot")}
      </ExampleCard>
      <ExampleCard title={["按各自目标归一化", "Normalize progress to independent targets"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RadialBarPlot testID="RingsRatio" summary={t("按各自目标归一化", "Normalize progress to independent targets")}
            max={100} data={targets.map(row => ({...row,value:row.done/row.goal*100}))}
            formatTooltip={(row,i) => row.label + " · " + targets[i].done + "/" + targets[i].goal} />
        </View>
        {props.footer?.("RingsRatio")}
      </ExampleCard>
      <ExampleCard title={["按骑行里程排名", "Rank routes by distance"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RadialBarPlot testID="RingsRank" summary={t("按骑行里程排名", "Rank routes by distance")}
            max={42} data={[28,40,16,32].map((value,i) => ({
              key:String(i),label:"ABCD"[i],value,
            })).sort((a,b) => b.value-a.value)} formatTooltip={(_,i,text) => "#" + (i+1) + " · " + text + " km"} />
        </View>
        {props.footer?.("RingsRank")}
      </ExampleCard>
      <ExampleCard title={["选中任务查看剩余工时", "Inspect the remaining time for a task"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RadialBarPlot testID="RingsSelect" summary={t("选中任务查看剩余工时", "Inspect the remaining time for a task")}
            data={jobs} max={40} selected={job()} onSelect={job.set} />
          <Text>{t("剩余工时","Remaining hours")} · {40-jobs[Number(job())].value} h</Text>
        </View>
        {props.footer?.("RingsSelect")}
      </ExampleCard>
    </ExampleList>
  );
}
