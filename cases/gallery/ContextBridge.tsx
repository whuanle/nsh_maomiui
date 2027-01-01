import * as css from "./ContextBridge.css.ts";
import { ContextBridge, I18nProvider, Text, View, captureContext, createI18n, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ContextBridgeExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const outer = captureContext();
  const alternate = createI18n({ locale: i18n.locale().startsWith("zh") ? "en-US" : "zh-CN" });
  function Language() {
    const local = useI18n();
    return <Text>{local.locale()} · {local.t("common.confirm")}</Text>;
  }
  return (
    <ExampleList testID="demo-ContextBridge">
      <ExampleCard title={["恢复外层语言环境", "Restore the outer language context"]}>
        {/* @demo */}
        <View style={css.field}>
          <I18nProvider value={alternate}>
            <Text style={css.note()}>{t("局部语言", "Local language")}</Text>
            <Language />
            <Text style={css.note()}>{t("桥接回外层", "Bridged to outer scope")}</Text>
            <ContextBridge snapshot={outer}><Language /></ContextBridge>
          </I18nProvider>
        </View>
        {props.footer?.("ContextBridge")}
      </ExampleCard>
    </ExampleList>
  );
}
