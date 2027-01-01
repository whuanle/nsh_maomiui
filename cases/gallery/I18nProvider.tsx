import * as css from "./I18nProvider.css.ts";
import { signal } from "nsh";
import { I18nProvider, Switch, Text, View, createI18n, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function I18nProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const en = signal(false);
  const zhCN = createI18n({ locale: "zh-CN" });
  const enUS = createI18n({ locale: "en-US" });
  function LocalText() {
    const locale = useI18n();
    return <Text testID="local-locale">{locale.locale()} · {locale.t("common.confirm")} · {locale.formatNumber(12345.67)}</Text>;
  }
  return (
    <ExampleList testID="demo-I18nProvider">
      <ExampleCard title={["局部语言与数字格式", "Local language and number formats"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("仅在下方使用英文", "Use English in the preview")} checked={en()} onChange={en.set} />
          <I18nProvider value={en() ? enUS : zhCN}><LocalText /></I18nProvider>
          <Text style={css.note()}>Gallery · {i18n.locale()}</Text>
        </View>
        {props.footer?.("I18nProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
