import * as css from "./ToastStack.css.ts";
import { Button, ToastStack, View, createToastStore, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ToastStackExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const queue = createToastStore();
  let next = 0;
  return (
    <ExampleList testID="demo-ToastStack">
      <ExampleCard title={["批量提示与数量限制", "Limit the visible queue"]}>
        {/* @demo */}
        <View style={css.stage}>
          <Button label={t("新增提示", "Add toast")} onPress={() => queue.show({
            title: t("已保存文件 ", "Saved file ") + (++next), tone: "success",
          })} />
          <ToastStack testID="toast-list" items={queue.items()} maxVisible={3} position="bottomLeft"
            onDismiss={queue.dismiss} onPauseChange={queue.pause} />
        </View>
        {props.footer?.("ToastStack")}
      </ExampleCard>
    </ExampleList>
  );
}
