import * as css from "./PlatformProvider.css.ts";
import { signal } from "nsh";
import { PlatformProvider, Switch, Text, View, useI18n, usePlatform } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlatformProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const host = usePlatform();
  const retina = signal(true);
  const simulated = { ...host, get scaleFactor() { return retina() ? 2 : 1; } };
  function PlatformInfo() {
    const current = usePlatform();
    return <Text testID="local-scale">{current.os} · {current.scaleFactor}×</Text>;
  }
  return (
    <ExampleList testID="demo-PlatformProvider">
      <ExampleCard title={["读取模拟平台的显示比例", "Read a simulated display scale"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("模拟双倍缩放", "Simulate 2× scale")} checked={retina()} onChange={retina.set} />
          <PlatformProvider value={simulated}><PlatformInfo /></PlatformProvider>
          <Text style={css.note()}>{t("宿主缩放", "Host scale")} · {host.scaleFactor}×</Text>
        </View>
        {props.footer?.("PlatformProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
