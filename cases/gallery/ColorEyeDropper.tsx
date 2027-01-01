import * as css from "./ColorEyeDropper.css.ts";
import { signal } from "nsh";
import { Button, Text, useI18n } from "maomi-ui";
import { ColorPicker, ColorEyeDropper } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ColorEyeDropperExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("#177c70");
  return (
    <ExampleList testID="demo-ColorEyeDropper">
      <ExampleCard title={["从屏幕取样", "Sample a screen color"]}>
        {/* @demo */}
        <ColorPicker value={selected()} format="hex" onChange={({ formatted }) => selected.set(formatted)} style={css.field}>
          <ColorEyeDropper testID="screen-picker" style={css.tile()} class={css.disabled} accessibilityLabel={t("屏幕取色", "Pick color")}>
            <Text>{t("屏幕取色", "Pick color")}</Text>
          </ColorEyeDropper>
          <Text style={css.note()}>{t("需要宿主支持系统取色器。", "Requires a host with a system color picker.")}</Text>
        </ColorPicker>
        <Text testID="selected-color">{t("当前颜色", "Current color")} · {selected()}</Text>
        <Button appearance="secondary" label={t("还原颜色", "Reset color")} onPress={() => selected.set("#177c70")} />
        {props.footer?.("ColorEyeDropper")}
      </ExampleCard>
    </ExampleList>
  );
}
