import * as css from "./GaugePlot.css.ts";
import { signal, token } from "nsh";
import { Switch, Slider, Text, View, useI18n } from "maomi-ui";
import { GaugePlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function GaugePlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const level = signal(72);
  const online = signal(false);
  return (
    <ExampleList testID="demo-GaugePlot">
      <ExampleCard title={["蓄水池水位与目标线", "Tank level and target marker"]}>
        {/* @demo */}
        <View style={css.sample}>
          <GaugePlot testID="tank-gauge" height={208} summary={t("蓄水池水位", "Tank level")}
            min={0} max={100} value={level()} target={80} format={n => n + "%"}
            bands={[
              { from: 0, to: 25, color: token("chart-5") },
              { from: 25, to: 80, color: token("chart-4") },
              { from: 80, to: 100, color: token("chart-2") },
            ]} />
          <Slider testID="tank-level" min={0} max={100} value={level()} step={1} marks={[0, 25, 80, 100]}
            accessibilityLabel={t("调整水位", "Adjust water level")}
            onChange={next => { if (typeof next === "number") level.set(next); }} />
          <Text testID="tank-target" style={css.note()}>
            {level() >= 80 ? t("已达到 80% 目标", "80% target reached") : t("距离目标还差 ", "Below target by ") + (80 - level()) + t(" 个百分点", " percentage points")}
          </Text>
        </View>
        {props.footer?.("GaugePlot")}
      </ExampleCard>
      <ExampleCard title={["零点两侧的温差", "Temperature above and below zero"]}>
        {/* @demo */}
        <View style={css.sample}>
          <GaugePlot testID="GaugeSigned" summary={t("零点两侧的温差", "Temperature above and below zero")}
            min={-25} max={25} value={-8} target={0} format={n => n + " °C"}
            bands={[{from:-25,to:0,color:token("chart-1")},{from:0,to:25,color:token("chart-3")}]} />
        </View>
        {props.footer?.("GaugeSigned")}
      </ExampleCard>
      <ExampleCard title={["工时预算与超额区间", "Hours used against a budget"]}>
        {/* @demo */}
        <View style={css.sample}>
          <GaugePlot testID="GaugeBudget" summary={t("工时预算与超额区间", "Hours used against a budget")}
            value={87} max={120} target={80} format={n => n + " / 80 h"}
            bands={[{from:0,to:80,color:token("chart-2")},{from:80,to:120,color:token("chart-4")}]} />
        </View>
        {props.footer?.("GaugeBudget")}
      </ExampleCard>
      <ExampleCard title={["设备离线与零读数", "Distinguish offline devices from a zero reading"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("设备在线","Online")} checked={online()} onChange={online.set} />
          <GaugePlot testID="GaugeMissing" summary={t("设备离线与零读数", "Distinguish offline devices from a zero reading")}
            value={online() ? 0 : null} max={3600} format={v => v + " rpm"} height={150} />
        </View>
        {props.footer?.("GaugeMissing")}
      </ExampleCard>
    </ExampleList>
  );
}
