import * as css from "./Menu.css.ts";
import { signal } from "nsh";
import { Button, Menu, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function MenuExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("");
  return (
    <ExampleList testID="demo-Menu">
      <ExampleCard title={["操作菜单与禁用项", "Menu actions and disabled items"]}>
        {/* @demo */}
        <View style={css.row}>
          <Menu trigger={<Button testID="Menu-trigger" label={t("更多操作", "More actions")} />}
            items={[
              { id: "copy", label: t("复制", "Copy"), testID: "copy-entry" },
              { id: "rename", label: t("重命名", "Rename") },
              { id: "remove", label: t("删除", "Delete"), disabled: true },
            ]} onSelect={selected.set} />
          <Text testID="menu-result">{t("最近选择", "Last choice")} · {selected() || "—"}</Text>
        </View>
        {props.footer?.("Menu")}
      </ExampleCard>
    </ExampleList>
  );
}
