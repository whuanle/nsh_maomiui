import * as css from "./SafeArea.css.ts";
import { signal } from "nsh";
import { SafeArea, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SafeAreaExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const all = signal(true);
  return (
    <ExampleList testID="demo-SafeArea">
      <ExampleCard title={["切换需要避让的边缘", "Choose safe edges"]}>
        {/* @demo */}
        <Switch label={t("避让四边", "Respect all edges")} checked={all()} onChange={all.set} />
        <SafeArea edges={all() ? ["top", "right", "bottom", "left"] : ["bottom"]} style={css.outline()}>
          <View style={css.tile()}><Text>{all() ? t("四边", "All edges") : t("仅底部", "Bottom only")}</Text></View>
        </SafeArea>
        <Text style={css.note()}>{t("间距由宿主提供。桌面窗口的安全边距通常为零。", "Insets come from the host and are usually zero on desktop.")}</Text>
        {props.footer?.("SafeArea")}
      </ExampleCard>
    </ExampleList>
  );
}
