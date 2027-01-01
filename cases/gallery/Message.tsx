import * as css from "./Message.css.ts";
import { signal } from "nsh";
import { Message, Switch, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function MessageExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const failed = signal(false);
  return (
    <ExampleList testID="demo-Message">
      <ExampleCard title={["成功与错误消息", "Success and error messages"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("模拟失败", "Simulate failure")} checked={failed()} onChange={failed.set} />
          <Message type={failed() ? "error" : "success"}
            content={failed() ? t("保存失败，请重试", "Save failed. Try again.") : t("已保存修改", "Changes saved")} />
        </View>
        {props.footer?.("Message")}
      </ExampleCard>
    </ExampleList>
  );
}
