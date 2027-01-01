import * as css from "./MenuBar.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { canMount, MenuBar } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function MenuBarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const shown = signal(true);
  return (
    <ExampleList testID="demo-MenuBar">
      <ExampleCard title={["宿主菜单与平台支持", "Menu availability on the host"]}>
        {/* @demo */}
        <View style={css.stack}>
          <If when={canMount("MenuBar")} else={<Text style={css.note()}>{t("内嵌菜单栏支持 Windows 和 Linux。macOS 使用系统菜单栏。", "Inline menus require Windows or Linux. macOS uses its system menu bar.")}</Text>}>
            <Switch label={t("显示菜单栏", "Show menu bar")} checked={shown()} onChange={shown.set} />
            <If when={shown()}><MenuBar testID="native-menu" class={css.bar} /></If>
          </If>
        </View>
        {props.footer?.("MenuBar")}
      </ExampleCard>
    </ExampleList>
  );
}
