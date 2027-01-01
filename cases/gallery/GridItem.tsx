import * as css from "./GridItem.css.ts";
import { signal } from "nsh";
import { Grid, GridItem, Switch, Text, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function GridItemExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const expanded = signal(true);
  return (
    <ExampleList testID="demo-GridItem">
      <ExampleCard title={["跨列显示推荐项", "Span multiple tracks"]}>
        {/* @demo */}
        <Switch label={t("首项跨两列", "Span two columns")} checked={expanded()} onChange={expanded.set} />
        <Grid columns={["1fr", "1fr", "1fr"]} gap={10}>
          <GridItem testID="feature" columnSpan={expanded() ? 2 : 1} style={css.feature()}>
            <Text style={css.accent()}>{t("推荐", "Featured")}</Text>
          </GridItem>
          {["A", "B", "C", "D"].map(label => <GridItem style={css.tile()}><Text>{label}</Text></GridItem>)}
        </Grid>
        {props.footer?.("GridItem")}
      </ExampleCard>
    </ExampleList>
  );
}
