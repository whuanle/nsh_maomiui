import * as css from "./ContextMenu.css.ts";
import { signal } from "nsh";
import { Button, ContextMenu, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ContextMenuExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("");
  return (
    <ExampleList testID="demo-ContextMenu">
      <ExampleCard title={["右键打开快捷操作", "Open with a secondary click"]}>
        {/* @demo */}
        <View style={css.row}>
          <ContextMenu trigger={<Button testID="ContextMenu-trigger" label={t("右键点击此处", "Right-click here")} />}
            items={[
              { id: "copy", label: t("复制", "Copy"), testID: "copy-entry" },
              { id: "rename", label: t("重命名", "Rename") },
              { id: "remove", label: t("删除", "Delete"), disabled: true },
            ]} onSelect={selected.set} />
          <Text testID="menu-result">{t("最近选择", "Last choice")} · {selected() || "—"}</Text>
        </View>
        {props.footer?.("ContextMenu")}
      </ExampleCard>
    </ExampleList>
  );
}
