import * as css from "./Pie.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Pie, Plot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PieExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const donut = signal(true);
  const active = signal<number | null>(null);
  const slices = () => [
    { name: t("门店", "Store"), value: 42, fill: "fill-chart-1" },
    { name: t("网站", "Web"), value: 28, fill: "fill-chart-2" },
    { name: t("应用", "App"), value: 19, fill: "fill-chart-3" },
    { name: t("电话", "Call"), value: 11, fill: "fill-chart-4" },
  ];
  const current = () => slices()[active() ?? -1];
  const grouped = () => [...slices().filter(d => d.value>=20),
    {name:t("其他","Other"),value:slices().filter(d => d.value<20).reduce((s,d) => s+d.value,0),fill:"fill-chart-5"}];
  const channel = signal<number | null>(null);
  return (
    <ExampleList testID="demo-Pie">
      <ExampleCard title={["订单渠道占比 · 饼图与环形图", "Share of orders · Pie and donut"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="pie-donut" label={t("环形图", "Donut")} checked={donut()} onChange={donut.set} />
          <Plot testID="orders-pie" data={slices()} summary={t("四种渠道的订单占比", "Orders by channel")} style={css.radial}
            motion={{ update: { duration: 250 } }} onHoverChange={({ index }) => active.set(index)}>
            <Pie<ReturnType<typeof slices>[number]> value="value" innerRadius={donut() ? "46%" : 0}
              outerRadius="74%" padAngle={0.035} cornerRadius={4}
              sliceClass={row => row.fill} label={row => row.name + " " + row.value + "%"} labelClass={css.label}
              labelLineClass={css.leader} labelGap={10} hoverLift={5} hoverDim={0.45} />
          </Plot>
          <Text testID="pie-readout" style={css.note()}>{current()
            ? current().name + " · " + current().value + "%"
            : t("悬停或用方向键查看各渠道占比。", "Hover or use arrow keys to inspect a channel.")}</Text>
        </View>
        {props.footer?.("Pie")}
      </ExampleCard>
      <ExampleCard title={["半环图展示渠道分布", "Channel mix in a semicircle"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="PieHalf" summary={t("半环图展示渠道分布", "Channel mix in a semicircle")} style={css.radial}
            data={slices()}>
            <Pie<ReturnType<typeof slices>[number]> value="value" innerRadius="50%" outerRadius="88%" startAngle={-Math.PI/2} endAngle={Math.PI/2}
              sliceClass={d => d.fill} padAngle={.02} />
          </Plot>
          <Text>{slices().map(d => d.name + " " + d.value + "%").join(" · ")}</Text>
        </View>
        {props.footer?.("PieHalf")}
      </ExampleCard>
      <ExampleCard title={["合并小于两成的渠道", "Combine channels below 20 percent"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="PieGroup" summary={t("合并小于两成的渠道", "Combine channels below 20 percent")} style={css.radial}
            data={grouped()}>
            <Pie<ReturnType<typeof slices>[number]> value="value" outerRadius="72%" label={d => d.name+" "+d.value+"%"}
              sliceClass={d => d.fill} labelClass={css.label} labelLineClass={css.leader} />
          </Plot>
        </View>
        {props.footer?.("PieGroup")}
      </ExampleCard>
      <ExampleCard title={["悬停突出单个扇区", "Emphasize a slice on hover"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="PieFocus" summary={t("悬停突出单个扇区", "Emphasize a slice on hover")} style={css.radial}
            data={slices()} onHoverChange={e => channel.set(e.index)}>
            <Pie<ReturnType<typeof slices>[number]> value="value" innerRadius="62%" outerRadius="82%" padAngle={.05} cornerRadius={7}
              sliceClass={d => d.fill} hoverLift={12} hoverDim={.2} />
          </Plot>
          <Text>{slices()[channel() ?? -1]?.name ?? t("指向一个扇区","Point at a slice")}</Text>
        </View>
        {props.footer?.("PieFocus")}
      </ExampleCard>
    </ExampleList>
  );
}
