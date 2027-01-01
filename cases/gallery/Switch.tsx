import * as css from "./Switch.css.ts";
import { signal } from "nsh";
import { Button, Switch, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SwitchExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const sync = signal(true);
  const wifi = signal(true);
  const busy = signal(false);
  const alerts = signal(false);
  return (
    <ExampleList testID="demo-Switch">
      <ExampleCard title={["选项联动", "Dependent settings"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch testID="sync-auto" label={t("自动同步", "Auto sync")} checked={sync()} onChange={sync.set}
            description={sync() ? t("文件更改后自动上传", "Upload changes automatically") : t("只在手动操作时上传", "Manual upload only")} />
          <Switch testID="sync-wifi" label={t("仅限 Wi-Fi", "Wi-Fi only")} checked={wifi()} disabled={!sync()} onChange={wifi.set} />
        </View>
        {props.footer?.("Switch")}
      </ExampleCard>
      <ExampleCard title={["加载时锁定开关", "Lock while loading"]}>
        {/* @demo */}
        <View style={css.row}>
          <Switch testID="alerts-opt-in" color="purple" label={t("消息提醒", "Notifications")} loading={busy()}
            checked={alerts()} onChange={alerts.set} />
          <Button testID="alerts-busy" label={busy() ? t("完成保存", "Finish saving") : t("模拟保存", "Simulate saving")}
            onPress={() => busy.set(!busy())} />
        </View>
        {props.footer?.("SwitchLoading")}
      </ExampleCard>
    </ExampleList>
  );
}
