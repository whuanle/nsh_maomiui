import * as css from "./LiquidPlot.css.ts";
import { token, signal } from "nsh";
import { Slider, Text, View, useI18n } from "maomi-ui";
import { LiquidPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function LiquidPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const liters = signal(680);
  const format = (n: number) => n + " L";
  const used = signal(85);
  return (
    <ExampleList testID="demo-LiquidPlot">
      <ExampleCard title={["监控储水罐余量", "Monitor water in a storage tank"]}>
        {/* @demo */}
        <View style={css.sample}>
          <LiquidPlot testID="water-tank" value={liters()} max={1000} format={format}
            summary={t("储水罐当前水量，容量一千升", "Water in a 1,000-liter tank")} />
          <Text style={css.readout()}>{t("已用容量", "Capacity used")} · {liters() / 10}%</Text>
          <Slider testID="tank-volume" accessibilityLabel={t("水量","Water level")} min={0} max={1000} step={10}
            value={liters()} onChange={v => { if (typeof v === "number") liters.set(v); }} />
        </View>
        {props.footer?.("LiquidPlot")}
      </ExampleCard>
      <ExampleCard title={["超量时保留原始读数", "Report overflows without losing the actual value"]}>
        {/* @demo */}
        <View style={css.sample}>
          <LiquidPlot testID="LiquidCapacity" summary={t("超量时保留原始读数", "Report overflows without losing the actual value")}
            value={1260} max={1000} color={token("chart-4")} format={v => v+" L"} height={178} />
          <Text>{t("容量 1,000 L · 超出 260 L","Capacity 1,000 L · Overflow 260 L")}</Text>
        </View>
        {props.footer?.("LiquidCapacity")}
      </ExampleCard>
      <ExampleCard title={["剩余容量与低水位提醒", "Remaining capacity and low level alert"]}>
        {/* @demo */}
        <View style={css.sample}>
          <LiquidPlot testID="LiquidRemaining" summary={t("剩余容量与低水位提醒", "Remaining capacity and low level alert")}
            value={100-used()} max={100} color={token(used()>80 ? "chart-4" : "chart-2")} />
          <Slider accessibilityLabel={t("已用容量","Used")} min={0} max={100} step={5} value={used()}
            onChange={v => { if (typeof v === "number") used.set(v); }} />
        </View>
        {props.footer?.("LiquidRemaining")}
      </ExampleCard>
      <ExampleCard title={["并排比较不同容量的水箱", "Compare tanks of different capacities"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={{flexDirection:"row",gap:12}}>
            <LiquidPlot value={90} max={100} class="flex-1" height={156} summary="90 / 100 L" />
            <LiquidPlot value={90} max={250} class="flex-1" height={156} color={token("chart-3")} summary="90 / 250 L" />
          </View>
          <Text>90 / 100 L · 90 / 250 L</Text>
        </View>
        {props.footer?.("LiquidPair")}
      </ExampleCard>
    </ExampleList>
  );
}
