import * as css from "./CommandScope.css.ts";
import { signal } from "nsh";
import { Button, CommandScope, Text, View, defineCommand, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CommandScopeExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const count = signal(0);
  const increment = defineCommand({
    id: "demo.add", label: () => t("增加计数", "Increment"), shortcut: "mod+shift+k",
    execute: () => { count.set(count() + 1); },
  });
  return (
    <ExampleList testID="demo-CommandScope">
      <ExampleCard title={["聚焦后使用快捷键", "Run a shortcut inside a focus scope"]}>
        {/* @demo */}
        <View style={css.field}>
          <CommandScope commands={[increment]} whenFocused>
            <Button testID="increment-command" command={increment} />
            <Text>{t("计数", "Count")} · {count()}</Text>
          </CommandScope>
          <Text style={css.note()}>{t("按钮聚焦时按 ⌘ / Ctrl + Shift + K", "Focus the button and press Cmd / Ctrl + Shift + K")}</Text>
        </View>
        {props.footer?.("CommandScope")}
      </ExampleCard>
    </ExampleList>
  );
}
