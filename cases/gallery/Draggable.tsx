import * as css from "./Draggable.css.ts";
import { signal } from "nsh";
import { DragDropProvider, Draggable, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DraggableExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const enabled = signal(true);
  const dragging = signal(false);
  return (
    <ExampleList testID="demo-Draggable">
      <ExampleCard title={["拖动手柄与自定义预览", "Custom drag preview"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("允许拖动", "Enable dragging")} checked={enabled()} onChange={enabled.set} />
          <DragDropProvider>
            <Draggable testID="drag-source" type="task" label="MO-1042" value={1042} disabled={!enabled()}
              preview={<Text>MO-1042</Text>} onDragStart={() => dragging.set(true)} onDragEnd={() => dragging.set(false)}>
              <View style={css.paper()}><Text>⠿　MO-1042</Text></View>
            </Draggable>
          </DragDropProvider>
          <Text>{dragging() ? t("拖动中", "Dragging") : t("已松开", "Released")}</Text>
        </View>
        {props.footer?.("Draggable")}
      </ExampleCard>
    </ExampleList>
  );
}
