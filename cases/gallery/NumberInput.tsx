import * as css from "./NumberInput.css.ts";
import { signal } from "nsh";
import { Button, NumberInput, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function NumberInputExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const quantity = signal<number | null>(2);
  const zoom = signal<number | null>(100);
  return (
    <ExampleList testID="demo-NumberInput">
      <ExampleCard title={["数量范围与小计", "Quantity limits and subtotal"]}>
        {/* @demo */}
        <View style={css.field}>
          <Text>{t("数量（1 到 10）", "Quantity (1 to 10)")}</Text>
          <NumberInput testID="quantity" accessibilityLabel={t("数量", "Quantity")} value={quantity()}
            min={1} max={10} step={1} onChange={quantity.set} />
          <Text testID="subtotal" style={css.note()}>{t("小计", "Subtotal")} · ¥{(quantity() ?? 0) * 12}</Text>
        </View>
        {props.footer?.("NumberInput")}
      </ExampleCard>
      <ExampleCard title={["自定义步长与单位", "Custom steps and units"]}>
        {/* @demo */}
        <View style={css.field}>
          <NumberInput testID="zoom-level" value={zoom()} min={25} max={200} step={25} controlsRight
            prefix={<Text>{t("缩放", "Zoom")}</Text>} suffix={<Text>%</Text>} onChange={zoom.set} />
          <Button label={t("还原为 100%", "Reset to 100%")} onPress={() => zoom.set(100)} />
        </View>
        {props.footer?.("NumberInputStep")}
      </ExampleCard>
    </ExampleList>
  );
}
