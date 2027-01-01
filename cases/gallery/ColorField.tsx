import * as css from "./ColorField.css.ts";
import { signal } from "nsh";
import { Button, Text, useI18n } from "maomi-ui";
import { ColorPicker, ColorField } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ColorFieldExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("#177c70");
  return (
    <ExampleList testID="demo-ColorField">
      <ExampleCard title={["编辑十六进制颜色", "Edit a hex color"]}>
        {/* @demo */}
        <ColorPicker value={selected()} format="hex" onChange={({ formatted }) => selected.set(formatted)} style={css.field}>
          <ColorField testID="hex-field" format="hex" style={css.input()} accessibilityLabel={t("十六进制颜色", "Hex color")} />
        </ColorPicker>
        <Text testID="selected-color">{t("当前颜色", "Current color")} · {selected()}</Text>
        <Button appearance="secondary" label={t("还原颜色", "Reset color")} onPress={() => selected.set("#177c70")} />
        {props.footer?.("ColorField")}
      </ExampleCard>
    </ExampleList>
  );
}
