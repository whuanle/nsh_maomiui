import * as css from "./EnvironmentProvider.css.ts";
import { signal } from "nsh";
import { EnvironmentProvider, Switch, Text, View, createI18n, createPlatformEnvironment, createThemeEnvironment, useI18n, usePlatform, useTheme } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function EnvironmentProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const compact = signal(false);
  const environment = {
    platform: createPlatformEnvironment(),
    locale: { locale: "en-US", direction: "ltr" as const, fallbackLocale: "en-US", messages: {}, i18n: createI18n({ locale: "en-US" }) },
    theme: createThemeEnvironment(() => ({ appearance: "light", density: compact() ? "compact" : "standard", motion: "reduced" })),
  };
  function Preview() {
    const platformInfo = usePlatform();
    const local = useI18n();
    const theme = useTheme();
    return <Text style={css.label()}>{platformInfo.os} · {local.locale()} · {theme.density}</Text>;
  }
  return (
    <ExampleList testID="demo-EnvironmentProvider">
      <ExampleCard title={["组合平台、语言和主题", "Supply a scoped environment"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("紧凑密度", "Compact density")} checked={compact()} onChange={compact.set} />
          <EnvironmentProvider environment={environment}>
            <View style={css.paper()}><Preview /></View>
          </EnvironmentProvider>
        </View>
        {props.footer?.("EnvironmentProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
