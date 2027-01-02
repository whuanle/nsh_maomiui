import * as css from "./SunburstPlot.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { CirclePackingPlot, SunburstPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SunburstPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const focus = signal<string | null>(null);
  const groups = () => [
    { key: "rd", label: t("研发","R&D"), children: [
      { key: "app", label: t("移动","App"), value: 23 }, { key: "web", label: t("网页","Web"), value: 15 },
      { key: "data", label: t("数据","Data"), value: 9 },
    ] },
    { key: "ops", label: t("运营","Ops"), children: [
      { key: "ads", label: t("广告","Ads"), value: 17 }, { key: "events", label: t("活动","Events"), value: 12 },
    ] },
    { key: "hr", label: t("行政","Admin"), children: [
      { key: "office", label: t("办公","Office"), value: 10 }, { key: "travel", label: t("差旅","Travel"), value: 14 },
    ] },
  ];
  const current = () => groups().find(row => row.key === focus());
  const inventory = () => [
    {key:"device",label:t("设备","Devices"),children:[
      {key:"mobile",label:t("移动","Mobile"),children:[
        {key:"phone",label:t("手机","Phone"),value:38}, {key:"pad",label:t("平板","Tablet"),value:17},
      ]},
      {key:"pc",label:t("电脑","PC"),value:28},
    ]},
    {key:"parts",label:t("配件","Parts"),value:34},
  ];
  const units = [43,26,15,6,5,3,2];
  const combined = () => [
    ...units.filter(n => n>=10).map((value,i) => ({key:String(i),label:"ABC"[i],value})),
    {key:"rest",label:t("其他","Other"),value:units.filter(n => n<10).reduce((a,b) => a+b,0)},
  ];
  const dept = signal("rd");
  function selectDepartment(key: string) {
    const parent = groups().find(group => group.key===key || group.children.some(d => d.key===key));
    if (parent) dept.set(parent.key);
  }
  return (
    <ExampleList testID="demo-SunburstPlot">
      <ExampleCard title={["按部门下钻查看预算", "Drill into departmental budgets"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button testID="budget-rd" size="small" label={t("查看研发部门","Show R&D")} onPress={() => focus.set("rd")} />
            <Button testID="budget-all" size="small" appearance="secondary" label={t("全部部门","All departments")}
              disabled={!focus()} onPress={() => focus.set(null)} />
            <Text testID="budget-current" style={css.readout()}>{current()?.label ?? t("全部","All")}</Text>
          </View>
          <SunburstPlot testID="budget-areas" data={groups()} height={304} rootKey={focus()}
            onSelect={key => { if (groups().some(row => row.key === key)) focus.set(key); }}
            summary={t("部门预算，单位为万元。点击部门查看明细。","Budgets in units of 10,000 CNY. Select a department for details.")} />
        </View>
        {props.footer?.("SunburstPlot")}
      </ExampleCard>
      <ExampleCard title={["三级品类与叶节点汇总", "Three levels of nested categories"]}>
        {/* @demo */}
        <View style={css.sample}>
          <SunburstPlot testID="SunDepth" summary={t("三级品类与叶节点汇总", "Three levels of nested categories")}
            data={inventory()} height={288} selected="mobile" />
        </View>
        {props.footer?.("SunDepth")}
      </ExampleCard>
      <ExampleCard title={["单层占比与小项合并", "Group small categories into Other"]}>
        {/* @demo */}
        <View style={css.sample}>
          <SunburstPlot testID="SunFlat" summary={t("单层占比与小项合并", "Group small categories into Other")}
            data={combined()} height={234} selected="rest" />
        </View>
        {props.footer?.("SunFlat")}
      </ExampleCard>
      <ExampleCard title={["旭日图联动圆形打包图", "Follow the same department across views"]}>
        {/* @demo */}
        <View style={css.sample}>
          <SunburstPlot testID="SunShared" summary={t("旭日图联动圆形打包图", "Follow the same department across views")}
            data={groups()} height={232} selected={dept()} onSelect={selectDepartment} />
          <CirclePackingPlot summary={t("所选部门的明细","Department details")} data={groups()} rootKey={dept()} height={185} />
        </View>
        {props.footer?.("SunShared")}
      </ExampleCard>
    </ExampleList>
  );
}
