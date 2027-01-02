import * as css from "./BulletPlot.css.ts";
import { token, signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { BulletPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function BulletPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const stricter = signal(false);
  const shops = () => [75,89,62,96].map((value,i) => ({
    key: String(i), label: t("门店 ", "Store ") + "ABCD"[i],
    value, target: stricter() ? 95 : 80, thresholds: [60,80,95],
  }));
  const progress = [47,91,84,73,52].map((value,i) => ({key:String(i),label:"ABCDE"[i],value,target:80}));
  return (
    <ExampleList testID="demo-BulletPlot">
      <ExampleCard title={["对照目标和达标区间", "Compare results with targets"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="bullet-strict" label={t("目标从 80% 提到 95%", "Raise target from 80% to 95%")}
            checked={stricter()} onChange={stricter.set} />
          <BulletPlot testID="shop-targets" data={shops()} max={100} selected="1" format={n => n + "%"}
            summary={t("各店按时送达率", "On-time delivery by store")} />
          <Text style={css.note()}>{t("竖线标记目标，底色在 60%、80%、95% 处分段。", "Markers indicate targets. Bands change at 60%, 80% and 95%.")}</Text>
        </View>
        {props.footer?.("BulletPlot")}
      </ExampleCard>
      <ExampleCard title={["每条产线单独设目标", "Individual targets for production lines"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BulletPlot testID="BulletSeparate" summary={t("每条产线单独设目标", "Individual targets for production lines")}
            max={160} data={[90,126,48].map((value,i) => ({
              key:String(i),label:"ABC"[i],value,target:[80,145,60][i],thresholds:[40,80,120],
            }))} format={v => v + " kg"} />
        </View>
        {props.footer?.("BulletSeparate")}
      </ExampleCard>
      <ExampleCard title={["筛选未完成目标的项目", "Show tasks below target"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BulletPlot testID="BulletShortfall" summary={t("筛选未完成目标的项目", "Show tasks below target")}
            max={100} data={progress.filter(d => d.value < d.target)} format={v => v + "%"} />
        </View>
        {props.footer?.("BulletShortfall")}
      </ExampleCard>
      <ExampleCard title={["预算消耗与超支提醒", "Flag overspending on a shared scale"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BulletPlot testID="BulletBudget" summary={t("预算消耗与超支提醒", "Flag overspending on a shared scale")}
            data={[730,1090,850].map((value,i) => ({
              key:String(i),label:"ABC"[i],value,target:900,color:token(value>900 ? "chart-4" : "chart-2"),
            }))} selected="1" format={v => "¥" + v} />
        </View>
        {props.footer?.("BulletBudget")}
      </ExampleCard>
    </ExampleList>
  );
}
