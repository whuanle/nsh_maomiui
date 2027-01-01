import * as css from "./Grid.css.ts";
import { signal } from "nsh";
import { Grid, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function GridExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const active = signal(true);
  return (
    <ExampleList testID="demo-Grid">
      <ExampleCard title={["固定列与自适应列", "Fixed and fractional tracks"]}>
        {/* @demo */}
        <Switch testID="Grid-mode" label={t("固定第一列", "Fix first column")} checked={active()} onChange={active.set} />
        <View style={css.frame()}>
          <Grid testID="Grid-layout" gap={10} columns={active() ? [80, "1fr", "2fr"] : ["1fr", "1fr", "1fr"]}>
            {["A", "B", "C"].map(label =>
              <View style={css.tile()} testID={"item-" + label}><Text>{label}</Text></View>
            )}
          </Grid>
        </View>
        {props.footer?.("Grid")}
      </ExampleCard>
    </ExampleList>
  );
}
