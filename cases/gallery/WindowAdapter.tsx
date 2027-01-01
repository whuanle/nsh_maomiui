import * as css from "./WindowAdapter.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { canMount, WindowAdapter } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function WindowAdapterExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  const reason = signal("—");
  return (
    <ExampleList testID="demo-WindowAdapter">
      <ExampleCard title={["打开子面板并读取关闭原因", "Read a child panel’s close reason"]}>
        {/* @demo */}
        <View style={css.stack}>
          <If when={canMount("Window")} else={<Text style={css.note()}>{t("请在支持此功能的桌面宿主中打开。", "Requires a supported desktop host.")}</Text>}>
            <Button label={t("打开示例窗口", "Open example window")} testID="open-WindowAdapter" disabled={open()} onPress={() => open.set(true)} />
            <Text>{t("关闭原因", "Close reason")} · {reason()}</Text>
            <WindowAdapter id="gallery-windowadapter" title={t("窗口适配器", "WindowAdapter")} defaultSize={{ width: 420, height: 230 }}
              open={open()} onOpenChange={open.set} onClosed={reason.set} kind="panel" parent="main">
              <View style={css.center}>
                <Text>WindowAdapter · Maomi UI</Text>
                <Button testID="close-window" label={t("关闭示例窗口", "Close example window")} onPress={() => open.set(false)} />
              </View>
            </WindowAdapter>
          </If>
        </View>
        {props.footer?.("WindowAdapter")}
      </ExampleCard>
    </ExampleList>
  );
}
