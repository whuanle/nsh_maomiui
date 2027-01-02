import * as css from "./DotMap.css.ts";
import { signal } from "nsh";
import { Slider, Button, Switch, Text, View, useI18n } from "maomi-ui";
import { type MapDot, type PlotCoordinate, DotMap } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DotMapExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const zoom = signal(false);
  const labels = signal(true);
  const outline = [[120.01,30.03],[120.03,30.09],[120.13,30.10],[120.16,30.05],[120.12,30.01],[120.06,30.015]] as const;
  const sites = () => [
    { key: "a", label: t("北仓","North"), position: [120.06,30.08], value: 45 },
    { key: "b", label: t("中转站","Hub"), position: [120.09,30.055], value: 118 },
    { key: "c", label: t("南仓","South"), position: [120.08,30.03], value: 82 },
    { key: "d", label: t("东门","East"), position: [120.13,30.07], value: 18 },
  ] as const;
  const detail = signal<{ at: PlotCoordinate; members: readonly MapDot[] } | null>(null);
  const depots = [[120.055,30.067],[120.105,30.073],[120.09,30.034]].flatMap(([lon,lat],i) =>
    [18,24,17,15].map((v,j) => ({
      key:i+"-"+j,label:"ABC"[i]+(j+1),value:v+i*4,
      position:[lon+(j%2 ? .004 : -.004),lat+(j<2 ? -.004 : .004)] as const,
    })));
  const cutoff = signal(40);
  const site = signal("b");
  return (
    <ExampleList testID="demo-DotMap">
      <ExampleCard title={["按经纬度查看园区站点", "Locate campus sites by coordinates"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="site-zoom" label={t("放大园区","Zoom in")} checked={zoom()} onChange={zoom.set} />
            <Switch testID="site-labels" label={t("显示站名","Show labels")} checked={labels()} onChange={labels.set} />
          </View>
          <DotMap testID="sites-map" data={sites()} outlines={[outline]} height={292} labels={labels()} zoom={zoom() ? 1.65 : 1}
            summary={t("站点货运量，单位为吨。气泡越大运量越高。","Larger bubbles indicate heavier loads, in tonnes.")} />
          <Text style={css.note()}>{t("虚构园区，使用本地轮廓和经纬度。","Fictional campus with local outlines and coordinates.")}</Text>
        </View>
        {props.footer?.("DotMap")}
      </ExampleCard>
      <ExampleCard title={["站点聚合与点击下钻", "Cluster sites and drill into a group"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" testID="cluster-home" appearance="secondary" disabled={!detail()}
              label={t("返回全图","Reset map")} onPress={() => detail.set(null)} />
            <Text testID="cluster-status">{detail() ? t("站点明细","Site detail") : t("全园 12 个站点","12 sites")}</Text>
          </View>
          <DotMap testID="MapCluster" summary={t("站点聚合与点击下钻", "Cluster sites and drill into a group")}
            data={detail()?.members ?? depots} outlines={[outline]} height={260} center={detail()?.at} zoom={detail()?5:1}
            clusterRadius={detail() ? 0 : 36} onClusterSelect={(members,at) => detail.set({members,at})} />
          <Text style={css.note()}>{detail()
            ? detail()!.members.map(d => d.label + " · " + d.value + " t").join("   /   ")
            : t("圆内是站点数，上方是货运总吨数。点击圆或按回车展开。","Numbers show site counts. Labels show total tonnes. Click or press Enter to expand.")}</Text>
        </View>
        {props.footer?.("MapCluster")}
      </ExampleCard>
      <ExampleCard title={["筛选大运量站点", "Filter sites by shipment weight"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Slider min={0} max={100} step={5} accessibilityLabel={t("筛选大运量站点", "Filter sites by shipment weight")} value={cutoff()}
            onChange={v => {if (typeof v==="number") cutoff.set(v);}} />
          <Text>≥ {cutoff()} t</Text>
          <DotMap testID="MapVolume" summary={t("筛选大运量站点", "Filter sites by shipment weight")}
            data={sites().filter(d => d.value >= cutoff())} outlines={[outline]} height={228}
            formatTooltip={(row,i,detail) => detail.split(" · ").slice(0,2).join(" · ") + " t"} />
        </View>
        {props.footer?.("MapVolume")}
      </ExampleCard>
      <ExampleCard title={["地图选点与运量排行", "Link markers with a ranked list"]}>
        {/* @demo */}
        <View style={css.sample}>
          <DotMap testID="MapInspect" summary={t("地图选点与运量排行", "Link markers with a ranked list")}
            data={sites()} outlines={[outline]} selected={site()} onSelect={site.set} />
          <View style={css.row}>
            {[...sites()].sort((a,b) => b.value-a.value).map(d =>
              <Button label={d.label+" · "+d.value+" t"} size="small" appearance={site() === d.key ? "primary" : "secondary"}
                onPress={() => site.set(d.key)} />)}
          </View>
        </View>
        {props.footer?.("MapInspect")}
      </ExampleCard>
    </ExampleList>
  );
}
