import * as css from "./SystemDialog.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { usePlatformServices } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SystemDialogExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const { systemDialog } = usePlatformServices();
  const result = signal("—");
  async function show() {
    const answer = await systemDialog.confirm({
      title: t("确认操作", "Confirm action"), description: t("此示例只记录选择。", "This example only displays the result."),
      confirmLabel: t("确认", "Confirm"), cancelLabel: t("取消", "Cancel"),
    });
    result.set(answer.ok ? t("已确认", "Confirmed") : answer.reason);
  }
  return (
    <ExampleList testID="demo-SystemDialog">
      <ExampleCard title={["原生确认与取消", "Native confirmation"]}>
        {/* @demo */}
        <View style={css.row}>
          <Button label={t("打开系统弹窗", "Open system dialog")} testID="overlay-system-alert" onPress={() => void show()} />
          <Text testID="system-result">{result()}</Text>
        </View>
        {props.footer?.("SystemDialog")}
      </ExampleCard>
    </ExampleList>
  );
}
