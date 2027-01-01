import * as css from "./WindowManagerProvider.css.ts";
import { Button, Text, View, useI18n } from "maomi-ui";
import { defineWindow, canMount, WindowManagerProvider, useWindowManager } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function WindowManagerProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  function Controls() {
    const manager = useWindowManager();
    const note = defineWindow({
      name: "gallery-managed-note", multiple: true,
      options: { title: "Note", defaultSize: { width: 320, height: 190 } },
      render(win) {
        return <View style={css.paper()}>
          <Text>{win.id}</Text>
          <Button label={t("关闭", "Close")} onPress={() => void win.close()} />
        </View>;
      },
    });
    return <View style={css.field}>
      <Button testID="managed-create" disabled={!canMount("Window")} label={t("新建便笺窗口", "New note window")}
        onPress={() => { manager.open(note, undefined); }} />
      <Text>{t("管理的窗口数", "Managed windows")} · {manager.windows().length}</Text>
    </View>;
  }
  return (
    <ExampleList testID="demo-WindowManagerProvider">
      <ExampleCard title={["在局部作用域管理窗口", "Manage windows in a local scope"]}>
        {/* @demo */}
        <WindowManagerProvider><Controls /></WindowManagerProvider>
        {props.footer?.("WindowManagerProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
