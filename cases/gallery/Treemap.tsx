import * as css from "./Treemap.css.ts";
import { token, signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Plot, Treemap } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TreemapExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const sorted = signal(true);
  const folders = () => [
    { name: t("照片", "Photos"), size: 26, fill: "fill-chart-1/25" },
    { name: t("文档", "Docs"), size: 12, fill: "fill-chart-2/25" },
    { name: t("视频", "Video"), size: 38, fill: "fill-chart-3/25" },
    { name: t("下载", "Files"), size: 16, fill: "fill-chart-4/25" },
    { name: t("其他", "Other"), size: 8, fill: "fill-chart-5/25" },
  ];
  const storage = () => [
    {id:"media",name:t("媒体","Media"),size:0,parent:""},
    {id:"files",name:t("文件","Files"),size:0,parent:""},
    ...folders().map((d,i) => ({...d,id:String(i),parent:i===0 || i===2 ? "media" : "files"})),
  ];
  const filter = signal(true);
  const large = () => folders().filter(d => !filter() || d.size>=15);
  const total = () => large().reduce((sum,d) => sum+d.size,0);
  return (
    <ExampleList testID="demo-Treemap">
      <ExampleCard title={["按目录占用空间分配面积", "Size folders by storage used"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="folder-sort" label={t("按大小排序", "Sort by size")} checked={sorted()} onChange={sorted.set} />
            <Text style={css.note()}>{t("已用空间", "Storage used")} · 100 GB</Text>
          </View>
          <Plot testID="folder-map" data={folders()} style={css.map}
            summary={t("五类文件占用空间，视频最大，38 GB", "Storage by folder. Video uses the most at 38 GB.")}>
            <Treemap<ReturnType<typeof folders>[number]> value="size" sort={sorted() ? "value" : "data"} paddingInner={5} cornerRadii={7}
              leafClass={row => row.fill} label="name" labelClass={css.label} labelPlacement="center"
              valueLabel={(_, value) => value + " GB"} valueLabelClass={css.value} inactiveOpacity={0.65} />
          </Plot>
        </View>
        {props.footer?.("Treemap")}
      </ExampleCard>
      <ExampleCard title={["多层目录与分组标题", "Nested folders with group labels"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="TreeFolders" summary={t("多层目录与分组标题", "Nested folders with group labels")} style={css.map}
            data={storage()}>
            <Treemap id="id" parent="parent" value="size" label="name" groupLabel="name"
              groupClass="fill-muted" groupLabelClass={css.label} paddingTop={26} paddingOuter={5}
              paddingInner={4} leafClass="fill-chart-1/30" labelClass={css.label} />
          </Plot>
        </View>
        {props.footer?.("TreeFolders")}
      </ExampleCard>
      <ExampleCard title={["面积代表容量，颜色代表活跃度", "Size by storage and shade by activity"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="TreeColor" summary={t("面积代表容量，颜色代表活跃度", "Size by storage and shade by activity")} style={css.map}
            data={folders().map((d,i) => ({...d,activity:[31,82,45,27,61][i]}))} colorScale={{type:"sequential",domain:[0,100],range:[token("muted"),token("chart-2")]}}>
            <Treemap value="size" colorValue="activity" paddingInner={4} label="name" labelClass={css.label}
              valueLabel={(_,v) => v + " GB"} valueLabelClass={css.value} />
          </Plot>
        </View>
        {props.footer?.("TreeColor")}
      </ExampleCard>
      <ExampleCard title={["筛选大目录并换算内部占比", "Recalculate shares after a size filter"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("至少 15 GB","15 GB or larger")} checked={filter()} onChange={filter.set} />
          <Plot testID="TreeTop" summary={t("筛选大目录并换算内部占比", "Recalculate shares after a size filter")} style={css.map}
            data={large()}>
            <Treemap<ReturnType<typeof folders>[number]> value="size" label="name"
              leafClass={d => d.fill} labelClass={css.label} paddingInner={6} labelPlacement="center"
              valueLabel={(_,v) => (100*v/total()).toFixed(1)+"%"} valueLabelClass={css.value} />
          </Plot>
        </View>
        {props.footer?.("TreeTop")}
      </ExampleCard>
    </ExampleList>
  );
}
