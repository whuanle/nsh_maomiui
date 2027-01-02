import * as css from "./VennPlot.css.ts";
import { signal } from "nsh";
import { Switch, Slider, Text, View, useI18n } from "maomi-ui";
import { VennPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function VennPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const common = signal(30);
  const sets = () => [
    { key: "online", label: t("线上", "Online"), value: 100 },
    { key: "store", label: t("门店", "Store"), value: 80 },
  ] as const;
  const more = signal(false);
  const triple = () => more() ? 16 : 10;
  const same = signal(false);
  const listA = new Set(["Lee","Yu","Chen","Wu","Xu"]);
  const listB = new Set(["Lee","Wu","Song","Zhou"]);
  const both = [...listA].filter(key => listB.has(key));
  return (
    <ExampleList testID="demo-VennPlot">
      <ExampleCard title={["识别两个渠道的重复用户", "Identify customers using both channels"]}>
        {/* @demo */}
        <View style={css.sample}>
          <VennPlot testID="audience-venn" sets={sets()} intersection={common()} height={240}
            summary={t("线上和实体店的用户交集", "Customers who use both channels")} />
          <Text testID="audience-unique" style={css.readout()}>{t("共同用户", "Overlap")} {common()} · {t("去重后", "Unique")} {180 - common()}</Text>
          <Slider testID="audience-common" accessibilityLabel={t("共同用户", "Overlap")} min={0} max={80} step={5}
            value={common()} onChange={v => { if (typeof v === "number") common.set(v); }} />
        </View>
        {props.footer?.("VennPlot")}
      </ExampleCard>
      <ExampleCard title={["三集合交集与去重人数", "Three sets and distinct visitors"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="triple-change" label={t("增加三方重叠","Increase triple overlap")} checked={more()} onChange={more.set} />
          <VennPlot testID="VennThree" summary={t("三集合交集与去重人数", "Three sets and distinct visitors")}
            sets={sets()} intersection={30} height={286} selected="online&store&app"
            third={{set:{key:"app",label:t("小程序","App"),value:60},withFirst:24,withSecond:18,all:triple()}} />
          <Text testID="triple-union" style={css.readout()}>{t("去重后 ","Unique ")}{100+80+60-30-24-18+triple()}</Text>
          <Text>{t("七个数字是互斥区域的人数，圆面积仅示意集合关系。","Counts refer to seven disjoint regions. Circle areas are schematic.")}</Text>
        </View>
        {props.footer?.("VennThree")}
      </ExampleCard>
      <ExampleCard title={["子集与完全重合", "Containment and identical sets"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("完全重合","Identical sets")} checked={same()} onChange={same.set} />
          <VennPlot testID="VennContain" summary={t("子集与完全重合", "Containment and identical sets")}
            height={214} sets={[sets()[0],{...sets()[1],value:same()?100:25}]} intersection={same()?100:25}
            selected="online&store" />
        </View>
        {props.footer?.("VennContain")}
      </ExampleCard>
      <ExampleCard title={["从名单计算交并比", "Jaccard similarity from member lists"]}>
        {/* @demo */}
        <View style={css.sample}>
          <VennPlot testID="VennSimilarity" summary={t("从名单计算交并比", "Jaccard similarity from member lists")}
            sets={[{key:"A",label:"A",value:listA.size},{key:"B",label:"B",value:listB.size}]}
            intersection={both.length} selected="A&B" />
          <Text>Jaccard · {(100*both.length / new Set([...listA,...listB]).size).toFixed(1)}%</Text>
        </View>
        {props.footer?.("VennSimilarity")}
      </ExampleCard>
    </ExampleList>
  );
}
