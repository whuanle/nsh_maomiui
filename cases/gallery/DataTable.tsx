import * as css from "./DataTable.css.ts";
import { signal } from "nsh";
import { DataTable, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DataTableExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const rows = [["MO-1042", "Lin Chen", "Oslo"], ["MO-1043", "Ivy Wu", "Paris"], ["MO-1044", "Sam Lee", "Tokyo"]];
  const selected = signal(0);
  return (
    <ExampleList testID="demo-DataTable">
      <ExampleCard title={["选中数据行与调整列宽", "Select rows and resize columns"]}>
        {/* @demo */}
        <View style={css.stack}>
          <DataTable testID="customers" style={css.data} rows={rows} rowSelectable resizableColumns
            selection={{ row: selected() }} onSelectionChange={item => selected.set(item?.row ?? -1)}
            columns={[
              { key: "id", title: t("订单", "Order"), width: 140 },
              { key: "customer", title: t("客户", "Customer"), width: 160 },
              { key: "city", title: t("城市", "City"), width: 140 },
            ]} />
          <Text testID="current-row">{rows[selected()]?.join(" · ") || t("未选择", "No selection")}</Text>
        </View>
        {props.footer?.("DataTable")}
      </ExampleCard>
    </ExampleList>
  );
}
