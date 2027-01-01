import * as css from "./UniformGrid.css.ts";
import { signal } from "nsh";
import { Switch, Text, UniformGrid, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function UniformGridExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const active = signal(true);
  return (
    <ExampleList testID="demo-UniformGrid">
      <ExampleCard title={["切换等宽列数", "Equal-width tracks"]}>
        {/* @demo */}
        <Switch testID="UniformGrid-mode" label={t("三列", "Three columns")} checked={active()} onChange={active.set} />
        <View style={css.frame()}>
          <UniformGrid testID="UniformGrid-layout" gap={10} columns={active() ? 3 : 2}>
            {["A", "B", "C", "D", "E", "F"].map(label =>
              <View style={css.tile()} testID={"item-" + label}><Text>{label}</Text></View>
            )}
          </UniformGrid>
        </View>
        {props.footer?.("UniformGrid")}
      </ExampleCard>
    </ExampleList>
  );
}
