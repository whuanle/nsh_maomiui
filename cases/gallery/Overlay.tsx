import * as css from "./Overlay.css.ts";
import { signal, type ViewRef } from "nsh";
import { Button, Overlay, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function OverlayExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const anchor = signal<ViewRef | null>(null);
  const open = signal(false);
  return (
    <ExampleList testID="demo-Overlay">
      <ExampleCard title={["锚定到触发按钮", "Anchor to the trigger"]}>
        {/* @demo */}
        <View style={css.row}>
          <View ref={anchor.set}>
            <Button label={t("显示浮层", "Show overlay")} testID="anchor" expanded={open()} onPress={() => open.set(!open())} />
          </View>
          <Overlay testID="overlay" open={open()} anchor={anchor()} onOpenChange={open.set} accessibilityLabel={t("提示", "Hint")}>
            <View style={css.paper()}><Text>{t("按 Esc 或点击外部关闭", "Press Esc or click outside to close")}</Text></View>
          </Overlay>
        </View>
        {props.footer?.("Overlay")}
      </ExampleCard>
    </ExampleList>
  );
}
