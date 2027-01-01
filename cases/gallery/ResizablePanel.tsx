import * as css from "./ResizablePanel.css.ts";
import { signal } from "nsh";
import { Button, ResizablePanel, ResizablePanelGroup, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ResizablePanelExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const folded = signal(false);
  const size = signal(150);
  return (
    <ExampleList testID="demo-ResizablePanel">
      <ExampleCard title={["折叠与恢复", "Collapse and restore"]}>
        {/* @demo */}
        <View style={css.row}>
          <Button testID="panel-fold" size="small" expanded={!folded()} onPress={() => folded.set(!folded())}
            label={folded() ? t("展开目录", "Show sidebar") : t("折叠目录", "Hide sidebar")} />
          <Text style={css.note()}>{t("折叠后，正文会占满剩余空间。", "The content fills the free space when the sidebar is hidden.")}</Text>
        </View>
        <ResizablePanelGroup style={css.panels} handleVariant="grip">
          <ResizablePanel testID="panel-sidebar" defaultSize={164} minSize={92} collapsed={folded()} variant="filled" color="purple">
            <View style={css.pane}><Text>{t("目录", "Sidebar")}</Text></View>
          </ResizablePanel>
          <ResizablePanel testID="panel-main" minSize={110} variant="outlined">
            <View style={css.pane}><Text>{t("正文", "Content")}</Text></View>
          </ResizablePanel>
        </ResizablePanelGroup>
        {props.footer?.("ResizablePanel")}
      </ExampleCard>
      <ExampleCard title={["受控宽度与边界", "Controlled width and bounds"]}>
        {/* @demo */}
        <View style={css.row}>
          {[100, 150, 220].map(n => <Button size="small" variant={size() === n ? "solid" : "outlined"}
            testID={"panel-size-" + n} label={n + " px"} onPress={() => size.set(n)} />)}
        </View>
        <ResizablePanelGroup style={css.panels} handleVariant="grip">
          <ResizablePanel size={size()} minSize={100} maxSize={220} testID="panel-sized" variant="filled"
            onSizeChange={value => size.set(Math.round(value))}>
            <View style={css.pane}><Text>{t("宽度", "Width")}</Text><Text testID="panel-readout">{size() + " px"}</Text></View>
          </ResizablePanel>
          <ResizablePanel variant="outlined"><View style={css.pane}><Text>{t("弹性面板", "Flexible panel")}</Text></View></ResizablePanel>
        </ResizablePanelGroup>
        {props.footer?.("ResizablePanelBounds")}
      </ExampleCard>
    </ExampleList>
  );
}
