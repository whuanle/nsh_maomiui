import * as css from "./TitleBar.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { canMount, Window, TitleBar } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TitleBarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  return (
    <ExampleList testID="demo-TitleBar">
      <ExampleCard title={["拖动自定义标题栏", "Drag a custom title bar"]}>
        {/* @demo */}
        <View style={css.stack}>
          <If when={canMount("Window") && canMount("TitleBar")} else={<Text style={css.note()}>{t("请在支持此功能的桌面宿主中打开。", "Requires a supported desktop host.")}</Text>}>
            <Button label={t("打开示例窗口", "Open example window")} testID="open-TitleBar" disabled={open()} onPress={() => open.set(true)} />
            <Window id="gallery-titlebar" title={t("原生标题栏", "TitleBar")} defaultSize={{ width: 420, height: 230 }}
              open={open()} onOpenChange={event => open.set(event.open)} titleBar={{ style: "hidden" }}>
              <TitleBar testID="sample-title" style={css.bar()}>
                <Text>{t("拖动这里移动窗口", "Drag here to move the window")}</Text>
              </TitleBar>
              <View style={css.center}>
                <Text>TitleBar · Maomi UI</Text>
                <Button testID="close-window" label={t("关闭示例窗口", "Close example window")} onPress={() => open.set(false)} />
              </View>
            </Window>
          </If>
        </View>
        {props.footer?.("TitleBar")}
      </ExampleCard>
    </ExampleList>
  );
}
