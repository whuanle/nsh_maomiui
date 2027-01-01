import * as css from "./Wrap.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, Wrap, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function WrapExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const active = signal(true);
  return (
    <ExampleList testID="demo-Wrap">
      <ExampleCard title={["容器宽度与换行", "Wrap to available width"]}>
        {/* @demo */}
        <Switch testID="Wrap-mode" label={t("收窄容器", "Narrow container")} checked={active()} onChange={active.set} />
        <View style={css.frame()}>
          <Wrap testID="Wrap-layout" gap={10} style={active() ? css.narrow : css.wide}>
            {["JavaScript", "CSS", "TypeScript", "Rust", "Swift", "Kotlin", "Go"].map(label =>
              <View style={css.tile()} testID={"item-" + label}><Text>{label}</Text></View>
            )}
          </Wrap>
        </View>
        {props.footer?.("Wrap")}
      </ExampleCard>
    </ExampleList>
  );
}
