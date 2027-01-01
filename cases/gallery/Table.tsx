import * as css from "./Table.css.ts";
import { signal } from "nsh";
import { Switch, Table, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TableExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const stripe = signal(true);
  return (
    <ExampleList testID="demo-Table">
      <ExampleCard title={["条纹行与对齐方式", "Striping and text alignment"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("显示条纹", "Striped rows")} checked={stripe()} onChange={stripe.set} />
          <Table testID="summary-table" variant={stripe() ? "striped" : "bordered"} caption={t("本周订单", "Orders this week")}
            columns={[{ key: "status", title: t("状态", "Status"), rowHeader: true },
              { key: "count", title: t("数量", "Count"), align: "end" }]}
            rows={[
              { id: "paid", cells: [t("已支付", "Paid"), 36] },
              { id: "pending", cells: [t("待支付", "Pending"), 12] },
              { id: "closed", cells: [t("已关闭", "Closed"), 3] },
            ]} footer={t("合计 51 单", "51 orders")} />
        </View>
        {props.footer?.("Table")}
      </ExampleCard>
    </ExampleList>
  );
}
