import * as css from "./WordCloudPlot.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { WordCloudPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function WordCloudPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const recent = signal(false);
  const feedback = () => [
    t("配送","Delivery"),t("服务","Service"),t("客服","Support"),t("包装","Packaging"),
    t("实惠","Value"),t("品质","Quality"),t("速度","Speed"),t("退换","Returns"),
    t("价格","Price"),t("体验","Experience"),t("物流","Logistics"),t("便捷","Convenience"),
  ].map((label,i) => ({
    key: String(i), label, value: (recent() ? [42,95,40,83,30,65,48,36,25,22,16,33] : [92,62,51,45,37,32,21,28,18,16,15,13])[i],
  }));
  const terms = "API UI Data API Export Code Time API UI Chart UI Chart Code Test API".split(" ");
  const counts = [...new Set(terms)].map(label => ({
    key:label,label,value:terms.filter(t => t===label).length,
  }));
  const tag = signal("UI");
  const tickets = [
    {id:"T01",tags:["UI","Font"]},{id:"T02",tags:["API","Export"]},
    {id:"T03",tags:["UI","Export","Font"]},{id:"T04",tags:["UI","Layout"]},
  ];
  const tags = [...new Set(tickets.flatMap(d => d.tags))].map(key => ({
    key,label:key,value:tickets.filter(d => d.tags.includes(key)).length,
  }));
  return (
    <ExampleList testID="demo-WordCloudPlot">
      <ExampleCard title={["按出现次数排列用户反馈", "Size feedback terms by frequency"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="cloud-recent" label={t("只看本周", "This week only")} checked={recent()} onChange={recent.set} />
          <WordCloudPlot testID="reviews-cloud" data={feedback()} height={268} selected="0"
            summary={t("反馈关键词出现次数", "Frequency of customer feedback keywords")} />
          <Text style={css.note()}>{t("聚焦后用左右方向键逐词读取", "Focus the chart and use the arrow keys to read each term")}</Text>
        </View>
        {props.footer?.("WordCloudPlot")}
      </ExampleCard>
      <ExampleCard title={["从原始标签统计词频", "Count tags from raw feedback"]}>
        {/* @demo */}
        <View style={css.sample}>
          <WordCloudPlot testID="WordsCount" summary={t("从原始标签统计词频", "Count tags from raw feedback")}
            data={counts} selected="API" />
        </View>
        {props.footer?.("WordsCount")}
      </ExampleCard>
      <ExampleCard title={["筛选高频词与显示排名", "Show top keywords by frequency"]}>
        {/* @demo */}
        <View style={css.sample}>
          <WordCloudPlot testID="WordsTop" summary={t("筛选高频词与显示排名", "Show top keywords by frequency")}
            data={feedback().sort((a,b) => b.value-a.value).slice(0,6)}
            formatTooltip={(_,i,text) => "#" + (i+1) + " · " + text} />
        </View>
        {props.footer?.("WordsTop")}
      </ExampleCard>
      <ExampleCard title={["点击关键词查看相关工单", "Select a keyword to list related tickets"]}>
        {/* @demo */}
        <View style={css.sample}>
          <WordCloudPlot testID="WordsFilter" summary={t("点击关键词查看相关工单", "Select a keyword to list related tickets")}
            data={tags} selected={tag()} onSelect={tag.set} height={180} />
          <Text>{tickets.filter(d => d.tags.includes(tag())).map(d => d.id).join(" · ")}</Text>
        </View>
        {props.footer?.("WordsFilter")}
      </ExampleCard>
    </ExampleList>
  );
}
