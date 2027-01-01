import * as css from "./Toast.css.ts";
import { signal } from "nsh";
import { Button, Toast, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ToastExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const archived = signal(false);
  return (
    <ExampleList testID="demo-Toast">
      <ExampleCard title={["可撤销的提示", "Undo a local action"]}>
        {/* @demo */}
        <View style={css.field}>
          <Button label={t("模拟归档", "Simulate archive")} disabled={archived()} onPress={() => archived.set(true)} />
          <If when={archived()}>
            <Toast testID="archived" title={t("已归档", "Archived")} description="MO-1042" tone="success"
              actionLabel={t("撤销", "Undo")} onAction={() => archived.set(false)} onDismiss={() => archived.set(false)} />
          </If>
        </View>
        {props.footer?.("Toast")}
      </ExampleCard>
    </ExampleList>
  );
}
