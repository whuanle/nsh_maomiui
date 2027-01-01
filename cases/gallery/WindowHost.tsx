import * as css from "./WindowHost.css.ts";
import { signal } from "nsh";
import { Button, Text, TextField, View, useI18n } from "maomi-ui";
import { defineWindow, WindowManagerProvider, WindowHost } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function WindowHostExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const draft = signal("Maomi UI");
  const editor = defineWindow({
    name: "gallery-embedded-editor",
    options: { title: "Draft", defaultSize: { width: 360, height: 220 } },
    render(win) {
      return <View style={css.paper()}>
        <Text>{win.mode}</Text>
        <TextField testID="host-draft" value={draft()} onChange={draft.set} />
        <If when={win.canPopOut && win.mode === "embedded"}>
          <Button label={t("独立打开", "Pop out")} onPress={() => { win.popOut(); }} />
        </If>
      </View>;
    },
  });
  return (
    <ExampleList testID="demo-WindowHost">
      <ExampleCard title={["在页面中嵌入窗口内容", "Embed a window in the current page"]}>
        {/* @demo */}
        <WindowManagerProvider>
          <WindowHost testID="embedded-host" id="gallery-embedded-editor" window={editor} params={undefined} mode="embedded" style={css.host} />
        </WindowManagerProvider>
        <Text>{t("共享草稿", "Shared draft")} · {draft()}</Text>
        {props.footer?.("WindowHost")}
      </ExampleCard>
    </ExampleList>
  );
}
