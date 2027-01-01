import * as css from "./DragDropProvider.css.ts";
import { signal } from "nsh";
import { DragDropProvider, Draggable, DropZone, Text, View, useDragDrop, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DragDropProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  function Session() {
    const drag = useDragDrop();
    const dropped = signal(false);
    return <View style={css.field}>
      <Draggable type="file" label="report.csv" value="report.csv" onDragStart={() => dropped.set(false)}>
        <View style={css.paper()}><Text>report.csv</Text></View>
      </Draggable>
      <DropZone id="archive" accept="file" label={t("归档", "Archive")} onDrop={() => dropped.set(true)}>
        <View style={css.frame()}><Text>{t("拖到这里归档", "Drop here to archive")}</Text></View>
      </DropZone>
      <Text>{drag.over() || drag.data()?.type || (dropped() ? t("已归档", "Archived") : t("等待拖动", "Ready"))}</Text>
    </View>;
  }
  return (
    <ExampleList testID="demo-DragDropProvider">
      <ExampleCard title={["观察拖放会话", "Inspect a drag session"]}>
        {/* @demo */}
        <DragDropProvider><Session /></DragDropProvider>
        {props.footer?.("DragDropProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
