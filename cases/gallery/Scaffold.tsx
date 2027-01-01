import * as css from "./Scaffold.css.ts";
import { signal } from "nsh";
import { Scaffold, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ScaffoldExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const footer = signal(true);
  return (
    <ExampleList testID="demo-Scaffold">
      <ExampleCard title={["页头、正文与页脚", "Header, content and footer"]}>
        {/* @demo */}
        <Switch checked={footer()} onChange={footer.set} label={t("显示页脚", "Show footer")} />
        <Scaffold style={css.shell()} header={<View style={css.tile()}><Text>{t("页头", "Header")}</Text></View>}
          footer={footer() ? <View style={css.tile()}><Text>{t("页脚", "Footer")}</Text></View> : null}>
          <View style={css.center}><Text>{t("可伸缩的正文区域", "Flexible content area")}</Text></View>
        </Scaffold>
        {props.footer?.("Scaffold")}
      </ExampleCard>
    </ExampleList>
  );
}
