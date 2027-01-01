import * as css from "./ColorPicker.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { ColorPicker, ColorField } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ColorPickerExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("#177c70");
  return (
    <ExampleList testID="demo-ColorPicker">
      <ExampleCard title={["通过预设切换受控颜色", "Controlled color presets"]}>
        {/* @demo */}
        <ColorPicker value={selected()} format="hex" onChange={({ formatted }) => selected.set(formatted)} style={css.field}>
          <ColorField style={css.input()} format="hex" accessibilityLabel={t("色值", "Hex value")} />
          <View style={css.row}>
            {["#177c70", "#536bcb", "#bf5035"].map(color =>
              <Button size="small" label={color} variant="outlined" onPress={() => selected.set(color)} />
            )}
          </View>
        </ColorPicker>
        <Text testID="selected-color">{t("当前颜色", "Current color")} · {selected()}</Text>
        <Button appearance="secondary" label={t("还原颜色", "Reset color")} onPress={() => selected.set("#177c70")} />
        {props.footer?.("ColorPicker")}
      </ExampleCard>
    </ExampleList>
  );
}
