import * as css from "./VStack.css.ts";
import { signal } from "nsh";
import { Switch, Text, VStack, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function VStackExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const active = signal(true);
  return (
    <ExampleList testID="demo-VStack">
      <ExampleCard title={["拉伸与左对齐", "Stretch or start alignment"]}>
        {/* @demo */}
        <Switch testID="VStack-mode" label={t("拉伸宽度", "Stretch items")} checked={active()} onChange={active.set} />
        <View style={css.frame()}>
          <VStack testID="VStack-layout" gap={10} align={active() ? "stretch" : "flex-start"}>
            {["A", "B", "C"].map(label =>
              <View style={css.tile()} testID={"item-" + label}><Text>{label}</Text></View>
            )}
          </VStack>
        </View>
        {props.footer?.("VStack")}
      </ExampleCard>
    </ExampleList>
  );
}
