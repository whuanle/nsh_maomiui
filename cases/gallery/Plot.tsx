import * as css from "./Plot.css.ts";
import { token, signal } from "nsh";
import { Text, Switch, ToggleGroup, View, useI18n } from "maomi-ui";
import { Bar, Plot, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const status = signal<"ready" | "loading" | "empty">("ready");
  const rows = [12, 29, 21, 32, 25].map((value, i) => ({ label: "ABCDE"[i], value }));
  const filled = signal(true);
  const hovering = signal<number | null>(null);
  const tip = () => {
    const d = rows[hovering() ?? -1];
    return d ? d.label + " · " + d.value + t(" 人"," visitors") : t("悬停查看站点","Hover over a site");
  };
  return (
    <ExampleList testID="demo-Plot">
      <ExampleCard title={["绘图容器的加载、空数据与正常状态", "Loading, empty and ready states"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ToggleGroup value={status()} allowDeselect={false} onValueChange={value => { if (value) status.set(value); }}
            options={[
              { value: "ready", label: t("正常", "Ready"), testID: "plot-ready" },
              { value: "loading", label: t("加载中", "Loading"), testID: "plot-loading" },
              { value: "empty", label: t("空数据", "Empty"), testID: "plot-empty" },
            ]} />
          <Plot testID="plot-state" summary={t("五个站点的访客数", "Visitors at five locations")}
            data={status() === "empty" ? [] : rows} loading={status() === "loading"}
            loadingLabel={t("正在加载访客记录", "Loading visitor counts")} emptyLabel={t("暂无访客记录", "No visits yet")}
            xScale={{ type: "band", paddingInner: 0.32, paddingOuter: 0.22 }} yScale={{ type: "linear", domain: [0, 40] }}
            style={css.plot}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => rows[i].label} labelStyle={css.axis()} />
            <Bar value="value" class={css.bar} cornerRadii={5} />
          </Plot>
        </View>
        {props.footer?.("Plot")}
      </ExampleCard>
      <ExampleCard title={["填充与描边容器", "Filled and outlined surfaces"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch checked={filled()} onChange={filled.set} label={t("填充背景","Fill background")} />
          <Plot testID="PlotSurface" summary={t("填充与描边容器", "Filled and outlined surfaces")} style={css.plot}
            data={rows} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} variant={filled() ? "filled" : "outlined"}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => rows[i].label} labelStyle={css.axis()} />
            <Bar value="value" class={css.bar} cornerRadii={5} />
          </Plot>
        </View>
        {props.footer?.("PlotSurface")}
      </ExampleCard>
      <ExampleCard title={["自定义悬浮提示与读数", "Custom tooltip content and readout"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="PlotTip" summary={t("自定义悬浮提示与读数", "Custom tooltip content and readout")} style={css.plot}
            data={rows} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} 
            tooltipPlacement="pointer" onHoverChange={e => hovering.set(e.index)}
            tooltipContent={<Text class="bg-card p-2 text-foreground rounded-md">{tip()}</Text>}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => rows[i].label} labelStyle={css.axis()} />
            <Bar value="value" class={css.bar} inactiveOpacity={.5} />
          </Plot>
          <Text>{tip()}</Text>
        </View>
        {props.footer?.("PlotTip")}
      </ExampleCard>
      <ExampleCard title={["按类别映射颜色", "Map categories to colors"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="PlotColor" summary={t("按类别映射颜色", "Map categories to colors")} style={css.plot}
            data={rows.map(d => ({...d, level:d.value>24?"high":"normal"}))} xScale={{type:"band",paddingInner:.3,paddingOuter:.15}} 
            colorScale={{type:"ordinal",domain:["normal","high"],range:[token("chart-1"),token("chart-4")]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" format={i => rows[i].label} labelStyle={css.axis()} />
            <Bar value="value" color="level" />
          </Plot>
          <Text>{t("超过 24 人的站点使用警示色","Sites with more than 24 visitors use the alert color")}</Text>
        </View>
        {props.footer?.("PlotColor")}
      </ExampleCard>
    </ExampleList>
  );
}
