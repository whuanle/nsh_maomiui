import * as css from "./List.css.ts";
import { signal } from "nsh";
import { List, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ListExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const records = Array.from({ length: 120 }, (_, index) => ({ id: "MO-" + (1001 + index) }));
  const reverse = signal(false);
  return (
    <ExampleList testID="demo-List">
      <ExampleCard title={["按键值复用行与反向排序", "Reverse a keyed list"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("倒序", "Descending")} checked={reverse()} onChange={reverse.set} />
          <List testID="order-list" items={reverse() ? [...records].reverse() : records}
            getItemKey={order => order.id} estimatedItemSize={42} style={css.list}
            renderItem={order => <View style={css.line()}><Text>{order.id}</Text></View>} />
        </View>
        {props.footer?.("List")}
      </ExampleCard>
    </ExampleList>
  );
}
