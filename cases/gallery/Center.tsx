import * as css from "./Center.css.ts";
import { signal } from "nsh";
import { Center, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CenterExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const active = signal(true);
  return (
    <ExampleList testID="demo-Center">
      <ExampleCard title={["水平与垂直居中", "Center within a box"]}>
        {/* @demo */}
        <Switch testID="Center-mode" label={t("垂直居中", "Center vertically")} checked={active()} onChange={active.set} />
        <View style={css.frame()}>
          <Center testID="Center-layout" gap={10} justify={active() ? "center" : "flex-start"} style={css.box}>
            {["A", "B", "C"].map(label =>
              <View style={css.tile()} testID={"item-" + label}><Text>{label}</Text></View>
            )}
          </Center>
        </View>
        {props.footer?.("Center")}
      </ExampleCard>
    </ExampleList>
  );
}
