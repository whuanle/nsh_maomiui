import * as css from "./Slider.css.ts";
import { signal } from "nsh";
import { Button, Slider, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SliderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const level = signal(4);
  const committed = signal(4);
  const volume = signal(45);
  return (
    <ExampleList testID="demo-Slider">
      <ExampleCard title={["带刻度的步进滑块", "Stepped slider with marks"]}>
        {/* @demo */}
        <View style={css.field}>
          <Slider testID="level" accessibilityLabel={t("步骤", "Step")} min={0} max={8} step={1} marks={[0, 2, 4, 6, 8]}
            value={level()} onChange={next => { if (typeof next === "number") level.set(next); }}
            onChangeEnd={next => { if (typeof next === "number") committed.set(next); }} />
          <Text testID="slider-committed" style={css.note()}>{t("已确认步骤", "Committed step")} · {committed()}</Text>
        </View>
        {props.footer?.("Slider")}
      </ExampleCard>
      <ExampleCard title={["百分比与重置", "Percentages and reset"]}>
        {/* @demo */}
        <View style={css.field}>
          <Slider color="purple" min={0} max={100} value={volume()} showValue formatValue={value => value + "%"}
            accessibilityLabel={t("音量", "Volume")} onChange={value => { if (typeof value === "number") volume.set(value); }} />
          <Button label={t("恢复 45%", "Reset to 45%")} onPress={() => volume.set(45)} />
        </View>
        {props.footer?.("SliderValue")}
      </ExampleCard>
    </ExampleList>
  );
}
