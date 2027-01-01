import * as css from "./Window.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { canMount, Window } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function WindowExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  return (
    <ExampleList testID="demo-Window">
      <ExampleCard title={["按需打开独立窗口", "Open a separate window"]}>
        {/* @demo */}
        <View style={css.stack}>
          <If when={canMount("Window")} else={<Text style={css.note()}>{t("请在支持此功能的桌面宿主中打开。", "Requires a supported desktop host.")}</Text>}>
            <Button label={t("打开示例窗口", "Open example window")} testID="open-Window" disabled={open()} onPress={() => open.set(true)} />
            <Window id="gallery-window" title={t("原生窗口", "Window")} defaultSize={{ width: 420, height: 230 }}
              open={open()} onOpenChange={event => open.set(event.open)}>
              <View style={css.center}>
                <Text>Window · Maomi UI</Text>
                <Button testID="close-window" label={t("关闭示例窗口", "Close example window")} onPress={() => open.set(false)} />
              </View>
            </Window>
          </If>
        </View>
        {props.footer?.("Window")}
      </ExampleCard>
    </ExampleList>
  );
}
