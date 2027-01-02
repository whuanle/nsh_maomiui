import * as css from "./Dot.css.ts";
import { token, signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Dot, Grid, Plot, PlotAxis } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const weighted = signal(true);
  const active = signal<number | null>(null);
  const routes = [
    [8, 1.8, 24], [16, 3.4, 86], [20, 1.5, 18], [28, 4.7, 50], [34, 2.9, 36],
    [42, 5.1, 70], [50, 3.8, 52], [54, 7.5, 100], [63, 6.5, 46], [71, 8.3, 92],
  ].map(([minutes, distance, orders]) => ({ minutes, distance, orders }));
  const point = () => routes[active() ?? -1];
  const far = signal(true);
  return (
    <ExampleList testID="demo-Dot">
      <ExampleCard title={["用气泡大小表示订单量", "Use bubble size to encode order volume"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="dot-weighted" label={t("按订单量调整大小", "Size by orders")} checked={weighted()} onChange={weighted.set} />
          <Plot testID="dot-routes" data={routes} x="minutes" y="distance" style={css.plot}
            summary={t("横轴为配送分钟数，纵轴为公里数", "Delivery minutes on X, kilometers on Y")}
            xScale={{ type: "linear", domain: [0, 80] }} yScale={{ type: "linear", domain: [0, 10] }}
            onHoverChange={({ index }) => active.set(index)}>
            <Grid ticks={4} class={css.grid} />
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" ticks={4} labelStyle={css.axis()} />
            <Dot value="distance" r={weighted() ? "orders" : 6} hitRadius={14} inactiveOpacity={0.45}
              rScale={weighted() ? { type: "sqrt", domain: [0, 100], range: [0, 17] } : null} class={css.bubble} />
          </Plot>
          <Text testID="dot-value" style={css.note()}>{point()
            ? point().minutes + " min · " + point().distance + " km · " + point().orders + t(" 单", " orders")
            : t("横轴为分钟，纵轴为公里。悬停或用方向键读取数据。", "Minutes on X, kilometers on Y. Hover or use arrow keys to inspect.")}</Text>
        </View>
        {props.footer?.("Dot")}
      </ExampleCard>
      <ExampleCard title={["四象限散点分析", "Scatter with quadrant guides"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="DotQuadrants" summary={t("四象限散点分析", "Scatter with quadrant guides")} style={css.plot}
            data={routes} x="minutes" y="distance" xScale={{type:"linear",domain:[0,80]}}
            yScale={{type:"linear",domain:[0,10]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" ticks={4} labelStyle={css.axis()} />
            <Grid x={[40]} y={[5]} class="stroke-muted-foreground" />
            <Dot value="distance" r={6} class={css.bubble} />
          </Plot>
          <Text>{t("分界线为 40 分钟与 5 公里","Guides at 40 minutes and 5 km")}</Text>
        </View>
        {props.footer?.("DotQuadrants")}
      </ExampleCard>
      <ExampleCard title={["按订单等级区分散点", "Encode order volume by color"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="DotCategory" summary={t("按订单等级区分散点", "Encode order volume by color")} style={css.plot}
            data={routes.map(r => ({...r,level:r.orders>=50?"large":"small"}))} x="minutes" y="distance" xScale={{type:"linear",domain:[0,80]}}
            yScale={{type:"linear",domain:[0,10]}}
            colorScale={{type:"ordinal",domain:["small","large"],range:[token("chart-2"),token("chart-4")]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" ticks={4} labelStyle={css.axis()} />
            <Dot value="distance" r={7} color="level" hitRadius={12} />
          </Plot>
        </View>
        {props.footer?.("DotCategory")}
      </ExampleCard>
      <ExampleCard title={["筛选长距离配送记录", "Filter long-distance deliveries"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("仅显示 5 公里以上","At least 5 km")} checked={far()} onChange={far.set} />
          <Plot testID="DotFilter" summary={t("筛选长距离配送记录", "Filter long-distance deliveries")} style={css.plot}
            data={routes.filter(r => !far() || r.distance>=5)} x="minutes" y="distance" xScale={{type:"linear",domain:[0,80]}}
            yScale={{type:"linear",domain:[0,10]}}>
            <PlotAxis placement="left" ticks={4} labelStyle={css.axis()} />
            <PlotAxis placement="bottom" ticks={4} labelStyle={css.axis()} />
            <Dot value="distance" r={6} class={css.bubble} />
          </Plot>
        </View>
        {props.footer?.("DotFilter")}
      </ExampleCard>
    </ExampleList>
  );
}
