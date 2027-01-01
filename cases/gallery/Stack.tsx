import * as css from "./Stack.css.ts";
import { signal } from "nsh";
import { Stack, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function StackExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const active = signal(true);
  return (
    <ExampleList testID="demo-Stack">
      <ExampleCard title={["切换主轴方向", "Change the main axis"]}>
        {/* @demo */}
        <Switch testID="Stack-mode" label={t("水平排列", "Horizontal")} checked={active()} onChange={active.set} />
        <View style={css.frame()}>
          <Stack testID="Stack-layout" gap={10} direction={active() ? "row" : "column"}>
            {["A", "B", "C"].map(label =>
              <View style={css.tile()} testID={"item-" + label}><Text>{label}</Text></View>
            )}
          </Stack>
        </View>
        {props.footer?.("Stack")}
      </ExampleCard>
    </ExampleList>
  );
}
