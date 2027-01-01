import * as css from "./HoverCard.css.ts";
import { signal } from "nsh";
import { Button, HoverCard, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function HoverCardExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  return (
    <ExampleList testID="demo-HoverCard">
      <ExampleCard title={["悬停或点击打开预览", "Hover or click for a preview"]}>
        {/* @demo */}
        <View style={css.row}>
          <HoverCard delay={300} closeDelay={160} open={open()} onOpenChange={open.set}
            trigger={<Button testID="hover-author" label="Lin Chen" expanded={open()} onPress={() => open.set(!open())} />}>
            <View style={css.stack}>
              <Text variant="subtitle">Lin Chen</Text>
              <Text>{t("设计团队 · 最近更新了 3 个文件", "Design team · Updated 3 files")}</Text>
            </View>
          </HoverCard>
          <Text>{t("悬停 300 毫秒显示作者资料", "Hover for 300 ms to view the profile")}</Text>
        </View>
        {props.footer?.("HoverCard")}
      </ExampleCard>
    </ExampleList>
  );
}
