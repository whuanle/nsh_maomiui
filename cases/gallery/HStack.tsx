import * as css from "./HStack.css.ts";
import { signal } from "nsh";
import { HStack, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function HStackExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const active = signal(true);
  return (
    <ExampleList testID="demo-HStack">
      <ExampleCard title={["两端对齐与居中", "Space between or center"]}>
        {/* @demo */}
        <Switch testID="HStack-mode" label={t("两端对齐", "Space between")} checked={active()} onChange={active.set} />
        <View style={css.frame()}>
          <HStack testID="HStack-layout" gap={10} justify={active() ? "space-between" : "center"}>
            {["A", "B", "C"].map(label =>
              <View style={css.tile()} testID={"item-" + label}><Text>{label}</Text></View>
            )}
          </HStack>
        </View>
        {props.footer?.("HStack")}
      </ExampleCard>
    </ExampleList>
  );
}
