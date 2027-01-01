import * as css from "./BottomSheet.css.ts";
import { signal } from "nsh";
import { BottomSheet, Button, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function BottomSheetExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  const unread = signal(false);
  return (
    <ExampleList testID="demo-BottomSheet">
      <ExampleCard title={["从底部选择选项", "Choose from a bottom sheet"]}>
        {/* @demo */}
        <View style={css.row}>
          <Button testID="open-BottomSheet" label={t("筛选消息", "Filter messages")} onPress={() => open.set(true)} />
          <Text>{unread() ? t("未读消息", "Unread messages") : t("全部消息", "All messages")}</Text>
          <BottomSheet title={t("筛选消息", "Filter messages")} open={open()} onOpenChange={open.set}>
            <View style={css.paper()}>
              <Switch label={t("仅看未读", "Unread only")} checked={unread()} onChange={unread.set} />
              <Button label={t("完成", "Done")} onPress={() => open.set(false)} />
            </View>
          </BottomSheet>
        </View>
        {props.footer?.("BottomSheet")}
      </ExampleCard>
    </ExampleList>
  );
}
