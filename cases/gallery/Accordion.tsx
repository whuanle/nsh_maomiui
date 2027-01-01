import * as css from "./Accordion.css.ts";
import { signal } from "nsh";
import { Accordion, Button, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function AccordionExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal<readonly string[]>(["ship"]);
  return (
    <ExampleList testID="demo-Accordion">
      <ExampleCard title={["多项展开与一键收起", "Open multiple sections and collapse all"]}>
        {/* @demo */}
        <View style={css.field}>
          <Accordion testID="result-details" multiple openKeys={open()} onOpenChange={open.set} options={[
            { key: "ship", title: t("发货时间", "Shipping"), content: <Text>{t("两个工作日内发出。", "Ships within two working days.")}</Text> },
            { key: "track", title: t("如何查询", "Tracking"), content: <Text>{t("发货后可在订单详情中查看运单号。", "Find the tracking number in your order.")}</Text> },
          ]} />
          <Button label={open().length ? t("全部收起", "Collapse all") : t("全部展开", "Expand all")}
            onPress={() => open.set(open().length ? [] : ["ship", "track"])} />
        </View>
        {props.footer?.("Accordion")}
      </ExampleCard>
    </ExampleList>
  );
}
