import * as css from "./Notify.css.ts";
import { signal } from "nsh";
import { Button, Notify, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function NotifyExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const read = signal(false);
  return (
    <ExampleList testID="demo-Notify">
      <ExampleCard title={["带操作的通知卡片", "Notification with an action"]}>
        {/* @demo */}
        <View style={css.field}>
          <If when={!read()} else={<Button label={t("重新显示", "Show again")} onPress={() => read.set(false)} />}>
            <Notify type="info" title={t("新评论", "New comment")} description={t("Lin 在设计稿中留下了评论。", "Lin commented on the design.")}
              action={{ text: t("标为已读", "Mark as read"), onClick: () => read.set(true) }} onClose={() => read.set(true)} />
          </If>
        </View>
        {props.footer?.("Notify")}
      </ExampleCard>
    </ExampleList>
  );
}
