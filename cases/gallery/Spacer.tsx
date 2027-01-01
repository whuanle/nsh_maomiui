import * as css from "./Spacer.css.ts";
import { signal } from "nsh";
import { Button, Spacer, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SpacerExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const flexible = signal(true);
  const gap = signal(24);
  return (
    <ExampleList testID="demo-Spacer">
      <ExampleCard title={["弹性占位与固定间距", "Flexible and fixed spacing"]}>
        {/* @demo */}
        <Switch testID="spacer-mode" label={t("填满剩余空间", "Fill available space")} checked={flexible()} onChange={flexible.set} />
        <View style={css.track()}>
          <View style={css.cell()}><Text>{t("文件名", "Filename")}</Text></View>
          <Spacer testID="spacer-gap" size={flexible() ? undefined : 24} axis="horizontal" />
          <View testID="spacer-end" style={css.cell()}><Text>{t("修改时间", "Modified")}</Text></View>
        </View>
        {props.footer?.("Spacer")}
      </ExampleCard>
      <ExampleCard title={["垂直间距", "Vertical spacing"]}>
        {/* @demo */}
        <View style={css.row}>
          {[8, 24, 48].map(size => <Button testID={"gap-" + size} label={size + " px"} size="small"
            variant={gap() === size ? "solid" : "outlined"} onPress={() => gap.set(size)} />)}
        </View>
        <View style={css.column()}>
          <Text>{t("标题", "Title")}</Text>
          <Spacer axis="vertical" size={gap()} testID="spacer-height" />
          <Text style={css.note()}>{t("正文", "Body")}</Text>
        </View>
        {props.footer?.("SpacerVertical")}
      </ExampleCard>
    </ExampleList>
  );
}
