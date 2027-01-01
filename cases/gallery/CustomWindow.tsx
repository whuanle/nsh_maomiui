import * as css from "./CustomWindow.css.ts";
import { signal, token } from "nsh";
import { Button, Switch, Text, View, useI18n } from "maomi-ui";
import { canMount, CustomWindow } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CustomWindowExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  const rounded = signal(true);
  return (
    <ExampleList testID="demo-CustomWindow">
      <ExampleCard title={["自定义圆角与边框", "Custom corners and borders"]}>
        {/* @demo */}
        <View style={css.stack}>
          <If when={canMount("Window")} else={<Text style={css.note()}>{t("请在支持此功能的桌面宿主中打开。", "Requires a supported desktop host.")}</Text>}>
            <Button label={t("打开示例窗口", "Open example window")} testID="open-CustomWindow" disabled={open()} onPress={() => open.set(true)} />
            <Switch label={t("圆角", "Rounded corners")} checked={rounded()} onChange={rounded.set} />
            <CustomWindow id="gallery-customwindow" title={t("自定义窗口", "CustomWindow")} defaultSize={{ width: 420, height: 230 }}
              open={open()} onOpenChange={event => open.set(event.open)}
              parent="main" closeOnEscape transparent cornerRadius={rounded() ? 18 : 0} borderWidth={2} borderColor={token("primary")}>
              <View style={css.center}>
                <Text>CustomWindow · Maomi UI</Text>
                <Button testID="close-window" label={t("关闭示例窗口", "Close example window")} onPress={() => open.set(false)} />
              </View>
            </CustomWindow>
          </If>
        </View>
        {props.footer?.("CustomWindow")}
      </ExampleCard>
    </ExampleList>
  );
}
