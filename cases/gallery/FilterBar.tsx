import * as css from "./FilterBar.css.ts";
import { signal } from "nsh";
import { Checkbox, FilterBar, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FilterBarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const paid = signal(false);
  const local = signal(false);
  return (
    <ExampleList testID="demo-FilterBar">
      <ExampleCard title={["组合条件与重置", "Combine and reset filters"]}>
        {/* @demo */}
        <View style={css.stack}>
          <FilterBar resetLabel={t("清除筛选", "Clear filters")} resetTestID="clear-filters"
            resetDisabled={!paid() && !local()} onReset={() => { paid.set(false); local.set(false); }}>
            <Checkbox label={t("已支付", "Paid")} checked={paid()} onChange={paid.set} />
            <Checkbox label={t("本地配送", "Local delivery")} checked={local()} onChange={local.set} />
          </FilterBar>
          <Text>{t("匹配订单", "Matching orders")} · {paid() ? (local() ? 8 : 18) : (local() ? 15 : 40)}</Text>
        </View>
        {props.footer?.("FilterBar")}
      </ExampleCard>
    </ExampleList>
  );
}
