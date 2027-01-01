import * as css from "./SplitView.css.ts";
import { horizontalSizeClass, signal } from "nsh";
import { Button, SplitView, Text, View, useI18n, useLayoutWidth } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SplitViewExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const detailOnly = signal(false);
  const selected = signal(0);
  const area = useLayoutWidth();
  const compact = () => area.width() < 600 || horizontalSizeClass() === "compact";
  const visibility = signal<"all" | "doubleColumn" | "detailOnly">("all");
  return (
    <ExampleList testID="demo-SplitView">
      <ExampleCard title={["列表与详情", "List and detail"]}>
        {/* @demo */}
        <View style={css.row} onLayout={area.onLayout}>
          <Button testID="split-visibility" size="small" appearance="secondary"
            label={detailOnly() ? t("显示列表", "Show list") : t("只看详情", "Detail only")}
            onPress={() => detailOnly.set(!detailOnly())} />
          <Text style={css.note()}>{t("选择一篇笔记查看内容", "Select a note to read")}</Text>
        </View>
        <SplitView testID="split-notes" style={css.split()} visibility={detailOnly() ? "detailOnly" : "all"}
          sidebarWidth={{ min: 108, ideal: 180, max: 300 }} detailMinWidth={180}
          sidebar={<View style={css.sidebar()}>
            {[t("旅行清单", "Packing list"), t("周末计划", "Weekend plans")].map((label, i) =>
              <Button testID={"split-note-" + i} label={label} variant={selected() === i ? "solid" : "text"}
                onPress={() => {
                  selected.set(i);
                  if (compact()) detailOnly.set(true);
                }} />
            )}
          </View>}
          detail={<View style={css.detail}>
            <Text testID="split-heading" variant="title">{selected() === 0 ? t("旅行清单", "Packing list") : t("周末计划", "Weekend plans")}</Text>
            <Text style={css.note()}>{selected() === 0 ? t("相机、充电器和雨具", "Camera, charger and umbrella") : t("周六上午去美术馆", "Museum on Saturday morning")}</Text>
          </View>} />
        {props.footer?.("SplitView")}
      </ExampleCard>
      <ExampleCard title={["文件夹、列表与预览", "Folders, files and preview"]}>
        {/* @demo */}
        <View style={css.row} onLayout={area.onLayout}>
          {(["all", "doubleColumn", "detailOnly"] as const).map((value, i) =>
            <Button testID={"columns-" + i} label={compact()
              ? t(["文件夹", "列表", "预览"][i], ["Folders", "Files", "Preview"][i])
              : t(["全部", "双栏", "详情"][i], ["All", "Two columns", "Detail"][i])}
              size="small" variant={visibility() === value ? "solid" : "outlined"} onPress={() => visibility.set(value)} />
          )}
        </View>
        <SplitView style={css.split()} visibility={visibility()} sidebarWidth={{ min: 96, ideal: 148 }}
          contentWidth={{ min: 110, ideal: 180 }} detailMinWidth={156}
          sidebar={<View style={css.column()}><Text>{t("文件夹", "Folders")}</Text></View>}
          content={<View style={css.detail}><Text>{t("文件列表", "Files")}</Text></View>}
          detail={<View style={css.column()}><Text>{t("文件预览", "Preview")}</Text></View>} />
        {props.footer?.("SplitViewColumns")}
      </ExampleCard>
    </ExampleList>
  );
}
