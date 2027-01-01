import * as css from "./Sheet.css.ts";
import { signal } from "nsh";
import { Button, Sheet, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SheetExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  const unread = signal(false);
  return (
    <ExampleList testID="demo-Sheet">
      <ExampleCard title={["侧边筛选面板", "Filter from a side sheet"]}>
        {/* @demo */}
        <View style={css.row}>
          <Button testID="open-Sheet" label={t("筛选消息", "Filter messages")} onPress={() => open.set(true)} />
          <Text>{unread() ? t("未读消息", "Unread messages") : t("全部消息", "All messages")}</Text>
          <Sheet title={t("筛选消息", "Filter messages")} open={open()} onOpenChange={open.set}>
            <View style={css.paper()}>
              <Switch label={t("仅看未读", "Unread only")} checked={unread()} onChange={unread.set} />
              <Button label={t("完成", "Done")} onPress={() => open.set(false)} />
            </View>
          </Sheet>
        </View>
        {props.footer?.("Sheet")}
      </ExampleCard>
    </ExampleList>
  );
}
