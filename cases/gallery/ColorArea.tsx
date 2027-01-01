import * as css from "./ColorArea.css.ts";
import { signal } from "nsh";
import { Button, Text, useI18n } from "maomi-ui";
import { ColorPicker, ColorArea } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ColorAreaExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("#177c70");
  return (
    <ExampleList testID="demo-ColorArea">
      <ExampleCard title={["拖动选取饱和度与明度", "Pick saturation and brightness"]}>
        {/* @demo */}
        <ColorPicker value={selected()} format="hex" onChange={({ formatted }) => selected.set(formatted)} style={css.field}>
          <ColorArea testID="color-area" accessibilityLabel={t("饱和度与明度", "Saturation and brightness")}
            style={css.area} panelStyle={css.panel} fillThumb thumbStyle={css.thumb} />
        </ColorPicker>
        <Text testID="selected-color">{t("当前颜色", "Current color")} · {selected()}</Text>
        <Button appearance="secondary" label={t("还原颜色", "Reset color")} onPress={() => selected.set("#177c70")} />
        {props.footer?.("ColorArea")}
      </ExampleCard>
    </ExampleList>
  );
}
