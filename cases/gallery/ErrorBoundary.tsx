import * as css from "./ErrorBoundary.css.ts";
import { Button, ErrorBoundary, Text, View, useErrorHandler, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ErrorBoundaryExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  function Fragile() {
    const reportError = useErrorHandler();
    return <Button testID="boundary-fail" label={t("模拟错误", "Simulate error")}
      onPress={() => reportError(new Error(t("预览生成失败", "Could not render preview")))} />;
  }
  return (
    <ExampleList testID="demo-ErrorBoundary">
      <ExampleCard title={["局部异常与重试", "Recover a failed section"]}>
        {/* @demo */}
        <View style={css.field}>
          <ErrorBoundary fallback={(error, retry) => <View style={css.paper()}>
            <Text>{String(error)}</Text>
            <Button testID="boundary-retry" label={t("重试", "Retry")} onPress={retry} />
          </View>}>
            <Fragile />
          </ErrorBoundary>
        </View>
        {props.footer?.("ErrorBoundary")}
      </ExampleCard>
    </ExampleList>
  );
}
