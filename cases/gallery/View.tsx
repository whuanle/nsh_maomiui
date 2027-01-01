import * as css from "./View.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ViewExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const horizontal = signal(true);
  const wrap = signal(true);
  return (
    <ExampleList testID="demo-View">
      <ExampleCard title={["水平与垂直排列", "Row and column"]}>
        {/* @demo */}
        <Switch testID="view-direction" label={t("水平排列", "Horizontal")} checked={horizontal()} onChange={horizontal.set} />
        <View testID="view-container" style={{ ...css.frame(), ...(horizontal() ? css.horizontal : css.vertical) }}>
          {["A", "B", "C"].map(letter =>
            <View testID={"view-" + letter} style={css.tile()}><Text style={css.letter()}>{letter}</Text></View>
          )}
        </View>
        {props.footer?.("View")}
      </ExampleCard>
      <ExampleCard title={["空间不足时自动换行", "Wrapping in a constrained view"]}>
        {/* @demo */}
        <Switch label={t("允许换行", "Wrap items")} checked={wrap()} onChange={wrap.set} />
        <View style={{ ...css.flex(), ...(wrap() ? css.wrap : {}) }}>
          {["Design", "Layout", "Motion", "Tokens", "Forms", "Media", "Theme"].map(label =>
            <View style={css.auto()}><Text>{label}</Text></View>
          )}
        </View>
        {props.footer?.("ViewWrap")}
      </ExampleCard>
    </ExampleList>
  );
}
