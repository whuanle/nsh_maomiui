import * as css from "./ColorSwatch.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { ColorPicker, ColorSwatch } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ColorSwatchExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("#177c70");
  return (
    <ExampleList testID="demo-ColorSwatch">
      <ExampleCard title={["点击色块并标记选中项", "Select a swatch"]}>
        {/* @demo */}
        <ColorPicker value={selected()} format="hex" onChange={({ formatted }) => selected.set(formatted)} style={css.field}>
          <View style={css.row}>
            {["#177c70", "#536bcb", "#bf5035", "#d5951e", "#a158a8"].map((color, i) =>
              <ColorSwatch testID={"swatch-" + i} color={color} accessibilityLabel={color} style={css.swatch}
                selectedStyle={css.selected()} />
            )}
          </View>
        </ColorPicker>
        <Text testID="selected-color">{t("当前颜色", "Current color")} · {selected()}</Text>
        <Button appearance="secondary" label={t("还原颜色", "Reset color")} onPress={() => selected.set("#177c70")} />
        {props.footer?.("ColorSwatch")}
      </ExampleCard>
    </ExampleList>
  );
}
