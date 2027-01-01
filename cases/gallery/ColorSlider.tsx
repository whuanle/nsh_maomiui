import * as css from "./ColorSlider.css.ts";
import { signal } from "nsh";
import { Button, Text, useI18n } from "maomi-ui";
import { ColorPicker, ColorSlider } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ColorSliderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("#177c70");
  return (
    <ExampleList testID="demo-ColorSlider">
      <ExampleCard title={["拖动色相轨道", "Drag the hue track"]}>
        {/* @demo */}
        <ColorPicker value={selected()} format="hex" onChange={({ formatted }) => selected.set(formatted)} style={css.field}>
          <ColorSlider testID="hue-track" channel="hue" style={css.slider} trackStyle={css.track} fillThumb thumbStyle={css.thumb}
            accessibilityLabel={t("色相", "Hue")} />
        </ColorPicker>
        <Text testID="selected-color">{t("当前颜色", "Current color")} · {selected()}</Text>
        <Button appearance="secondary" label={t("还原颜色", "Reset color")} onPress={() => selected.set("#177c70")} />
        {props.footer?.("ColorSlider")}
      </ExampleCard>
    </ExampleList>
  );
}
