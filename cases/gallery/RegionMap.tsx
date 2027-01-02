import * as css from "./RegionMap.css.ts";
import { token, signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { PlotMetric, RegionMap, type MapRegion } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function RegionMapExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("west");
  const zones: MapRegion[] = [
    { key: "west", label: "A", value: 96, labelAt: [1.5, 2.2],
      rings: [[[0, 1], [1, 4], [3.5, 4], [3, 2], [2, 0.5]]] },
    { key: "north", label: "B", value: 218, labelAt: [4.8, 3.2],
      rings: [[[3, 2], [3.5, 4], [6, 4.5], [7, 2.5], [5, 2]]] },
    { key: "south", label: "C", value: 145, labelAt: [4, 1],
      rings: [[[2, 0.5], [3, 2], [5, 2], [6, 0], [4, 0]]] },
    { key: "east", label: "D", value: 62, labelAt: [6.8, 1.3],
      rings: [[[5, 2], [7, 2.5], [8, 1], [6, 0]]] },
  ];
  const busiest = zones.reduce((a, b) => (b.value ?? 0) > (a.value ?? 0) ? b : a);
  const key = signal("north");
  const current = () => zones.find(z => z.key===key())!;
  return (
    <ExampleList testID="demo-RegionMap">
      <ExampleCard title={["园区访客分布 · 点击区域查看人数", "Campus visitors · Select a zone for details"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button testID="zone-busiest" label={t("定位访客最多的区域", "Find busiest zone")} size="small"
              onPress={() => selected.set(busiest.key)} />
            <Text style={css.note()}>{t("模拟边界 · 颜色越深人数越多", "Fictional zones · Darker shading means more visits")}</Text>
          </View>
          <RegionMap testID="visitor-map" height={244} regions={zones} selected={selected()} onSelect={selected.set}
            summary={t("四个区域的访客人数", "Visitors across four zones")}
            describe={zone => zone.label + " · " + zone.value + t(" 人", " visitors")} />
        </View>
        {props.footer?.("RegionMap")}
      </ExampleCard>
      <ExampleCard title={["按容量阈值分级着色", "Classify zones by capacity"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RegionMap testID="RegionRanges" summary={t("按容量阈值分级着色", "Classify zones by capacity")}
            regions={zones} color={r => token(r.value! > 180 ? "chart-4" : r.value! > 120 ? "chart-3" : "chart-2")}
            describe={r => r.label + " · " + r.value + (r.value! > 180 ? t(" 超限"," Over capacity") : "")} />
        </View>
        {props.footer?.("RegionRanges")}
      </ExampleCard>
      <ExampleCard title={["多边形内环与飞地", "Polygon holes and detached islands"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RegionMap testID="RegionHole" summary={t("多边形内环与飞地", "Polygon holes and detached islands")}
            regions={[
              {key:"A",label:"A",value:80,labelAt:[1,3],rings:[
                [[0,0],[6,0],[6,5],[0,5]], [[2,1],[4,1],[4,4],[2,4]], [[7,1],[8,1],[8,2],[7,2]],
              ]},
              {key:"B",label:"B",value:45,labelAt:[3,2.5],rings:[[[2,1],[4,1],[4,4],[2,4]]]},
            ]} />
        </View>
        {props.footer?.("RegionHole")}
      </ExampleCard>
      <ExampleCard title={["点击区域联动指标卡", "Select a region to update a metric"]}>
        {/* @demo */}
        <View style={css.sample}>
          <RegionMap testID="RegionDetail" summary={t("点击区域联动指标卡", "Select a region to update a metric")}
            regions={zones} selected={key()} onSelect={key.set} />
          <PlotMetric label={t("区域 ","Zone ") + current().label} value={String(current().value)} />
        </View>
        {props.footer?.("RegionDetail")}
      </ExampleCard>
    </ExampleList>
  );
}
