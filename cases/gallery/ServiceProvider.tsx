import * as css from "./ServiceProvider.css.ts";
import { ServiceProvider, Text, View, createServiceToken, useI18n, useService } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ServiceProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const currency = createServiceToken<string>("currency");
  function Price() {
    const symbol = useService(currency);
    return <Text>{symbol} 25.00</Text>;
  }
  return (
    <ExampleList testID="demo-ServiceProvider">
      <ExampleCard title={["在子树中覆盖服务", "Override a service in a child scope"]}>
        {/* @demo */}
        <View style={css.field}>
          <ServiceProvider services={[currency.provide(() => "¥")]}>
            <Text>{t("默认货币", "Default currency")}</Text>
            <Price />
            <ServiceProvider services={[currency.provide(() => "€")]}>
              <Text>{t("当前分店", "Local branch")}</Text>
              <Price />
            </ServiceProvider>
          </ServiceProvider>
        </View>
        {props.footer?.("ServiceProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
