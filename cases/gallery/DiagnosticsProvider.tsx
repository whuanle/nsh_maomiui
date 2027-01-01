import * as css from "./DiagnosticsProvider.css.ts";
import { Button, DiagnosticsProvider, Text, View, createDiagnostics, useDiagnostics, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DiagnosticsProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const diagnostics = createDiagnostics();
  function Monitor() {
    const log = useDiagnostics();
    const latest = () => log.events().filter(item => item.name === "load").at(-1);
    const measure = () => log.measure("load", () => new Promise<void>(resolve => setTimeout(resolve, 180)));
    return <View style={css.row}>
      <Button testID="measure" label={t("模拟加载", "Simulate loading")} onPress={() => void measure()} />
      <Text testID="elapsed">{Math.round(latest()?.durationMs ?? 0)} ms</Text>
    </View>;
  }
  return (
    <ExampleList testID="demo-DiagnosticsProvider">
      <ExampleCard title={["测量一次操作耗时", "Measure an operation"]}>
        {/* @demo */}
        <DiagnosticsProvider value={diagnostics}><Monitor /></DiagnosticsProvider>
        {props.footer?.("DiagnosticsProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
