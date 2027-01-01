import * as css from "./PlatformServicesProvider.css.ts";
import { Text, View, useI18n } from "maomi-ui";
import { usePlatformServices, PlatformServicesProvider } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlatformServicesProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const services = usePlatformServices();
  function Status() {
    const scoped = usePlatformServices();
    return <View style={css.stack}>
      {(["clipboard", "picker", "systemDialog"] as const).map(name =>
        <Text>{name} · {scoped.capability(name).status()}</Text>
      )}
    </View>;
  }
  return (
    <ExampleList testID="demo-PlatformServicesProvider">
      <ExampleCard title={["读取当前宿主的功能状态", "Read host capabilities"]}>
        {/* @demo */}
        <View style={css.paper()}>
          <Text variant="subtitle">{t("平台能力", "Host capabilities")}</Text>
          <PlatformServicesProvider services={services}><Status /></PlatformServicesProvider>
        </View>
        {props.footer?.("PlatformServicesProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
