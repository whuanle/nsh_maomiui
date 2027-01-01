import * as css from "./Toolbar.css.ts";
import { signal } from "nsh";
import { Text, Toolbar, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ToolbarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const size = signal(16);
  return (
    <ExampleList testID="demo-Toolbar">
      <ExampleCard title={["调整字号与禁用边界", "Adjust type size with disabled limits"]}>
        {/* @demo */}
        <View style={css.field}>
          <Toolbar testID="type-tools" accessibilityLabel={t("字号", "Type size")} items={[
            { id: "minus", label: "A−", disabled: size() <= 12 },
            { id: "plus", label: "A+", disabled: size() >= 24 },
            { id: "reset", label: t("还原", "Reset"), disabled: size() === 16 },
          ]} onAction={id => size.set(id === "reset" ? 16 : size() + (id === "plus" ? 2 : -2))} />
          <Text testID="type-size" style={{ ...css.preview, fontSize: size() }}>Maomi UI · {size()} px</Text>
        </View>
        {props.footer?.("Toolbar")}
      </ExampleCard>
    </ExampleList>
  );
}
