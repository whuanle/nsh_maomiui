import * as css from "./DropZone.css.ts";
import { signal } from "nsh";
import { DragDropProvider, Draggable, DropZone, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DropZoneExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const accepted = signal("");
  return (
    <ExampleList testID="demo-DropZone">
      <ExampleCard title={["按类型接收拖动项", "Accept only matching items"]}>
        {/* @demo */}
        <DragDropProvider>
          <View style={css.field}>
            <View style={css.row}>
              {["report.csv", "photo.jpg"].map(file =>
                <Draggable type={file.endsWith("csv") ? "table" : "image"} label={file} value={file}>
                  <View style={css.tile()}><Text>{file}</Text></View>
                </Draggable>
              )}
            </View>
            <DropZone id="inbox" accept="table" label={t("接收表格", "Accept tables")} onDrop={data => accepted.set(String(data.value))}>
              <View style={css.frame()}>
                <Text>{t("仅接收 CSV 表格", "CSV files only")}</Text>
                <Text testID="drop-result" style={css.accent()}>{accepted() || "—"}</Text>
              </View>
            </DropZone>
          </View>
        </DragDropProvider>
        {props.footer?.("DropZone")}
      </ExampleCard>
    </ExampleList>
  );
}
