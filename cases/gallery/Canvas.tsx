import * as css from "./Canvas.css.ts";
import { signal, token } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { canMount, Canvas } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CanvasExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const percent = signal(50);
  return (
    <ExampleList testID="demo-Canvas">
      <ExampleCard title={["绘制可调整的进度条", "Draw a variable progress bar"]}>
        {/* @demo */}
        <View style={css.field}>
          <If when={canMount("Canvas")} else={<Text>{t("此平台使用文字进度", "Text progress on this platform")}</Text>}>
            <Each of={[percent()]} key={value => value}>{value =>
              <Canvas testID="drawing" style={css.bar} accessible role="image" accessibilityLabel={value() + "%"}
                draw={(context, { width, height }) => {
                  context.fillStyle = token("muted");
                  context.fillRect(0, 0, width, height);
                  context.fillStyle = token("primary");
                  context.fillRect(0, 0, width * value() / 100, height);
                }} />
            }</Each>
          </If>
          <Button label={percent() + "% · " + t("增加 25%", "Add 25%")} onPress={() => percent.set((percent() + 25) % 125)} />
        </View>
        {props.footer?.("Canvas")}
      </ExampleCard>
    </ExampleList>
  );
}
