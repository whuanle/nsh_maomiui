import * as css from "./WindowTitleBar.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { WindowTitleBar } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function WindowTitleBarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const subtitle = signal(true);
  return (
    <ExampleList testID="demo-WindowTitleBar">
      <ExampleCard title={["预览标题、副标题和操作区", "Preview the title, subtitle and actions"]}>
        {/* @demo */}
        <View style={css.frame()}>
          <WindowTitleBar testID="sample-chrome" embedded title={t("项目文档", "Project notes")}
            subtitle={subtitle() ? "Maomi UI" : undefined} titleBarVariant="filled" actions={
              <Button size="small" label={subtitle() ? t("隐藏副标题", "Hide subtitle") : t("显示副标题", "Show subtitle")}
                onPress={() => subtitle.set(!subtitle())} />
            } />
          <Text style={css.note()}>{t("内嵌预览不会移动主窗口。", "This embedded preview leaves the main window in place.")}</Text>
        </View>
        {props.footer?.("WindowTitleBar")}
      </ExampleCard>
    </ExampleList>
  );
}
