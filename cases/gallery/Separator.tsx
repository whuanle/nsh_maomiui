import * as css from "./Separator.css.ts";
import { signal } from "nsh";
import { Separator, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SeparatorExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const thick = signal(false);
  return (
    <ExampleList testID="demo-Separator">
      <ExampleCard title={["实线、虚线与点线", "Solid, dashed and dotted"]}>
        {/* @demo */}
        <Switch testID="separator-weight" label={t("加粗分隔线", "Thick lines")} checked={thick()} onChange={thick.set} />
        <View style={css.stack}>
          {(["solid", "dashed", "dotted"] as const).map(variant => (
            <View style={css.stack}>
              <Text style={css.note()}>{variant}</Text>
              <Separator testID={"line-" + variant} orientation="horizontal" variant={variant} color="primary" thickness={thick() ? 3 : 1} />
            </View>
          ))}
        </View>
        {props.footer?.("Separator")}
      </ExampleCard>
      <ExampleCard title={["垂直分隔", "Vertical separators"]}>
        {/* @demo */}
        <View style={css.row}>
          <Text>{t("今天", "Today")}</Text>
          <Separator orientation="vertical" style={css.vertical} />
          <Text>{t("已同步", "Synced")}</Text>
          <Separator orientation="vertical" color="cyan" thickness={2} style={css.vertical} />
          <Text>{t("共 12 项", "12 items")}</Text>
        </View>
        {props.footer?.("SeparatorVertical")}
      </ExampleCard>
    </ExampleList>
  );
}
