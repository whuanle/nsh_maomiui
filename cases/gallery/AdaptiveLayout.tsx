import * as css from "./AdaptiveLayout.css.ts";
import { signal } from "nsh";
import { AdaptiveLayout, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function AdaptiveLayoutExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const compact = signal(false);
  return (
    <ExampleList testID="demo-AdaptiveLayout">
      <ExampleCard title={["在 480 点处切换布局", "Switch at a 480-point breakpoint"]}>
        {/* @demo */}
        <Switch testID="compact-layout" label={t("窄屏预览", "Compact preview")} checked={compact()} onChange={compact.set} />
        <AdaptiveLayout breakpoint={480} style={compact() ? css.narrow : css.wide}
          compact={<View style={css.paper()}><Text>{t("紧凑模式", "Compact")}</Text><Text>MO-1042</Text></View>}>
          <View style={css.row}>
            <Text variant="subtitle">MO-1042</Text>
            <Text>{t("已发货", "Shipped")}</Text>
            <Text>{t("预计明天送达", "Expected tomorrow")}</Text>
          </View>
        </AdaptiveLayout>
        {props.footer?.("AdaptiveLayout")}
      </ExampleCard>
    </ExampleList>
  );
}
