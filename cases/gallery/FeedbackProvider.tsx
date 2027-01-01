import * as css from "./FeedbackProvider.css.ts";
import { Button, FeedbackProvider, View, useFeedback, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FeedbackProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  function Send() {
    const { message } = useFeedback();
    return <Button testID="send-message" label={t("发送消息", "Send message")}
      onPress={() => message.success({ content: t("已保存", "Saved"), duration: 2 })} />;
  }
  return (
    <ExampleList testID="demo-FeedbackProvider">
      <ExampleCard title={["局部消息队列", "A local feedback queue"]}>
        {/* @demo */}
        <View style={css.stage}>
          <FeedbackProvider maxCount={2} top={48}><Send /></FeedbackProvider>
        </View>
        {props.footer?.("FeedbackProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
