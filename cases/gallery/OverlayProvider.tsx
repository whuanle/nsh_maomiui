import * as css from "./OverlayProvider.css.ts";
import { signal } from "nsh";
import { Button, OverlayProvider, Text, View, useDialog, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function OverlayProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  function Confirm() {
    const dialog = useDialog();
    const result = signal("—");
    async function ask() {
      const ok = await dialog.confirm({ title: t("确认发送这条示例消息？", "Send this sample message?") });
      result.set(ok ? t("已确认", "Confirmed") : t("已取消", "Cancelled"));
    }
    return <View style={css.row}>
      <Button label={t("模拟发送", "Simulate sending")} onPress={() => void ask()} />
      <Text>{result()}</Text>
    </View>;
  }
  return (
    <ExampleList testID="demo-OverlayProvider">
      <ExampleCard title={["等待对话框结果", "Await a confirmation"]}>
        {/* @demo */}
        <OverlayProvider><Confirm /></OverlayProvider>
        {props.footer?.("OverlayProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
