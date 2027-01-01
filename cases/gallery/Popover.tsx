import * as css from "./Popover.css.ts";
import { signal } from "nsh";
import { Button, Popover, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PopoverExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  return (
    <ExampleList testID="demo-Popover">
      <ExampleCard title={["点击查看详细信息", "Click for file details"]}>
        {/* @demo */}
        <View style={css.row}>
          <Popover open={open()} onOpenChange={open.set} trigger={<Button testID="file-info" label={t("文件详情", "File info")} />}>
            <View style={css.stack}>
              <Text variant="subtitle">Gallery.tsx</Text>
              <Text>{t("类型 · TypeScript 源文件", "Type · TypeScript source")}</Text>
              <Button appearance="secondary" label={t("关闭", "Close")} onPress={() => open.set(false)} />
            </View>
          </Popover>
        </View>
        {props.footer?.("Popover")}
      </ExampleCard>
    </ExampleList>
  );
}
