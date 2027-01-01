import * as css from "./DockArea.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { DockArea, type DockAreaLayout } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DockAreaExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const arrange = (split: boolean): DockAreaLayout => ({
    center: { type: "split", axis: "horizontal", children: split
      ? [{ type: "tabs", panels: ["files"] }, { type: "tabs", panels: ["preview"] }]
      : [{ type: "tabs", panels: ["files", "preview"] }] },
  });
  const layout = signal(arrange(true));
  const label = (id: string) => id === "files" ? t("文件", "Files") : t("预览", "Preview");
  return (
    <ExampleList testID="demo-DockArea">
      <ExampleCard title={["在标签组与分栏之间切换", "Switch between docked tabs and a split"]}>
        {/* @demo */}
        <View style={css.row}>
          <Button testID="dock-tabs" label={t("合并标签", "Group tabs")} onPress={() => layout.set(arrange(false))} />
          <Button label={t("左右分栏", "Split panels")} onPress={() => layout.set(arrange(true))} />
        </View>
        <DockArea testID="dock-preview" layout={layout()} onLayoutChange={event => layout.set(event.layout)}
          panels={[{ id: "files", closable: false }, { id: "preview", closable: false }]}
          style={css.dock} tabBarStyle={css.bar()} tabStyle={css.tab} handleStyle={css.divider()}
          renderTab={({ panel, active }) => <Text style={active ? css.accent() : css.note()}>{label(panel)}</Text>}
          renderPanel={({ id }) => <View style={css.center}><Text>{id === "files" ? "draft.txt" : t("示例正文", "Sample text")}</Text></View>} />
        {props.footer?.("DockArea")}
      </ExampleCard>
    </ExampleList>
  );
}
