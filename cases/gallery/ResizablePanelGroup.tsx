import * as css from "./ResizablePanelGroup.css.ts";
import { signal } from "nsh";
import { ResizablePanel, ResizablePanelGroup, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ResizablePanelGroupExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const sizes = signal<readonly number[]>([]);
  const locked = signal(false);
  return (
    <ExampleList testID="demo-ResizablePanelGroup">
      <ExampleCard title={["拖动分隔手柄", "Drag the resize handle"]}>
        {/* @demo */}
        <View style={css.row}>
          <Switch label={t("锁定分栏", "Lock resizing")} testID="panels-lock" checked={locked()} onChange={locked.set} />
          <Text testID="panels-widths" style={css.note()}>
            {sizes().length ? sizes().map(n => Math.round(n) + " px").join(" / ") : t("拖动中间的分隔线查看宽度", "Drag the divider to inspect widths")}
          </Text>
        </View>
        <ResizablePanelGroup testID="panels-horizontal" style={css.panels} disabled={locked()} direction="horizontal"
          handleVariant="grip" handleAccessibilityLabel={t("调整左右宽度", "Resize columns")} onLayoutChange={sizes.set}>
          <ResizablePanel testID="panels-left" defaultSize={210} minSize={90} variant="filled" color="primary">
            <View style={css.pane}><Text>{t("资源", "Assets")}</Text></View>
          </ResizablePanel>
          <ResizablePanel minSize={100} variant="outlined">
            <View style={css.pane}><Text>{t("编辑区", "Editor")}</Text></View>
          </ResizablePanel>
        </ResizablePanelGroup>
        {props.footer?.("ResizablePanelGroup")}
      </ExampleCard>
      <ExampleCard title={["纵向面板组", "Vertical layout"]}>
        {/* @demo */}
        <ResizablePanelGroup testID="panels-vertical" style={css.vertical} direction="vertical"
          handleColor="primary" handleVariant="grip" handleAccessibilityLabel={t("调整上下高度", "Adjust heights")}>
          <ResizablePanel defaultSize={124} minSize={60} variant="filled">
            <View style={css.pane}><Text>{t("预览", "Preview")}</Text></View>
          </ResizablePanel>
          <ResizablePanel minSize={52} variant="outlined">
            <View style={css.pane}><Text>{t("运行日志", "Run log")}</Text></View>
          </ResizablePanel>
        </ResizablePanelGroup>
        {props.footer?.("ResizablePanelGroupVertical")}
      </ExampleCard>
    </ExampleList>
  );
}
