import * as css from "./Icon.css.ts";
import { signal } from "nsh";
import { Button, Icon, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function IconExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const angle = signal(0);
  return (
    <ExampleList testID="demo-Icon">
      <ExampleCard title={["尺寸与语义色", "Sizes and tones"]}>
        {/* @demo */}
        <View style={css.row}>
          {([16, 24, 32, 40] as const).map(size =>
            <View style={css.sample}>
              <Icon glyph="★" size={size} tone="primary" accessibilityLabel={t("星标", "Star")} />
              <Text style={css.note()}>{String(size)} px</Text>
            </View>
          )}
          <Icon glyph="✓" size={28} tone="green" accessibilityLabel={t("成功", "Success")} />
          <Icon glyph="!" size={28} tone="orange" accessibilityLabel={t("警告", "Warning")} />
          <Icon glyph="×" size={28} tone="danger" accessibilityLabel={t("错误", "Error")} />
        </View>
        {props.footer?.("Icon")}
      </ExampleCard>
      <ExampleCard title={["方向与旋转", "Rotation"]}>
        {/* @demo */}
        <View style={css.row}>
          <View style={css.icon()}>
            <Icon glyph="➜" testID="icon-arrow" size={30} tone="primary" rotation={angle()}
              accessibilityLabel={t("方向", "Direction") + " " + angle() + "°"} />
          </View>
          <Button testID="icon-rotate" label={t("旋转 90°", "Rotate 90°")} onPress={() => angle.set((angle() + 90) % 360)} />
          <Button appearance="secondary" label={t("复位", "Reset")} onPress={() => angle.set(0)} />
          <Text testID="icon-angle" style={css.note()}>{angle() + "°"}</Text>
        </View>
        {props.footer?.("IconRotation")}
      </ExampleCard>
    </ExampleList>
  );
}
