import { signal, Text, token, View, type Size, type JSX } from "nsh";
import { Button, Slider, Toggle, typography, useI18n, useTheme, useWindowInfo } from "maomi-ui";
import { DiffView, Editor, type DiffStats } from "maomi-ui-editor";
import { TextView } from "maomi-ui-editor/view";
import { ColorPicker, ColorSwatch } from "maomi-ui/experimental";
import { canMount, Canvas, CustomWindow, PlatformGate } from "maomi-ui/platform";
import { Bar, Plot, PlotAxis } from "maomi-ui-plot";

function exampleStyles() {
  const theme = useTheme();
  const i18n = useI18n();
  const copy = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const panel = () => ({
    gap: 10, padding: theme.metrics.panel, borderWidth: 1, borderColor: theme.tokens.border,
    borderRadius: theme.tokens.radiusControl, backgroundColor: theme.tokens.base,
  });
  const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 } as const;
  const body = () => ({ ...typography.body, color: theme.tokens.text });
  return { copy, panel, body, row };
}

type DemoProps = { footer?: (name: string) => JSX.Element };

export function EditingExample(props: DemoProps = {}) {
  const { copy, panel, body, row } = exampleStyles();
  const original = "Maomi";
  const draft = signal("");
  const locked = signal(false);
  const caret = signal("1, 1");
  const target = signal("");
  const changes = signal<DiffStats>({ added: 0, deleted: 0, hunks: 0 });
  const summary = () => copy("与原稿比较", "Compare to original") + "  +" + changes().added + "  −" + changes().deleted;
  return (
    <View style={panel()} testID="editing-example">
      {/* @demo */}
      <View style={row}>
        <Toggle label={copy("只读", "Read only")} pressed={locked()} onPressedChange={locked.set} testID="editor-lock" />
        <Button label={copy("恢复原稿", "Restore original")} appearance="secondary" testID="editor-reset"
          onPress={() => draft.set(original)} />
        <Text style={body()}>{copy("行，列 · ", "Line, column · ") + caret()}</Text>
      </View>
      <Editor value={draft()} readOnly={locked()} onChange={draft.set} testID="adapter-editor"
        accessibilityLabel={copy("草稿", "Draft")} placeholder={copy("输入草稿", "Enter a draft")}
        style={{ height: 108, borderWidth: 1, borderColor: token("border") }}
        onSelectionChange={([first]) => {
          if (first) caret.set((first.head.line + 1) + ", " + (first.head.column + 1));
        }} />
      {props.footer?.("Editor")}
      {/* @demo */}
      <TextView testID="adapter-document"
        markdown={copy("草稿长度", "Draft length") + " **" + draft().length + "** · [" + copy("查看原稿", "Original") + "](#original)"}
        onLinkPress={({ url }) => target.set(url)} />
      {target() === "#original" ? <Text style={body()}>{copy("原稿 · ", "Original · ") + original}</Text> : null}
      {props.footer?.("TextView")}
      {/* @demo */}
      <Text style={body()}>{summary()}</Text>
      <DiffView testID="adapter-diff" accessibilityLabel={summary()} before={original} after={draft()}
        onStatsChange={changes.set} style={{ height: 130 }} />
      {props.footer?.("DiffView")}
    </View>
  );
}

export function PlotExample() {
  const { copy, panel, body, row } = exampleStyles();
  const points = [{ name: "A", count: 12 }, { name: "B", count: 18 }];
  const empty = signal(false);
  const loading = signal(false);
  const current = signal<number | null>(null);
  const describe = (index: number) => points[index].name + " · " + points[index].count;
  return (
    <View style={panel()} testID="plot-example">
      <View style={row}>
        <Toggle testID="plot-loading" label={copy("加载中", "Loading")} pressed={loading()} onPressedChange={loading.set} />
        <Toggle testID="plot-empty" label={copy("空数据", "Empty")} pressed={empty()} onPressedChange={empty.set} />
        <Text style={body()}>{copy("订单数", "Orders")}</Text>
      </View>
      <Plot data={empty() ? [] : points} x="name" y="count" xScale={{ type: "band", paddingInner: 0.3 }}
        summary={copy("订单数", "Orders") + " · " + points.map((_, index) => describe(index)).join(", ")}
        loading={loading()} testID="adapter-plot" style={{ height: 126, marginBottom: 24 }}
        onHoverChange={({ index }) => current.set(index)}
        accessibilityValue={current() === null ? null : { text: describe(current()!) }}>
        <PlotAxis placement="bottom" format={(index) => points[index]?.name ?? ""} />
        <Bar value="count" class="fill-chart-1" />
      </Plot>
    </View>
  );
}

function dimensions({ width, height }: Size) {
  return Math.round(width) + " × " + Math.round(height);
}

const previewSize = { width: 510, height: 300 };

function PreviewSizeControl() {
  const { copy, row, body } = exampleStyles();
  const info = useWindowInfo();
  const next = () => info.size.width < 600 ? { width: 680, height: 400 } : previewSize;
  return (
    <View style={row}>
      <Text testID="preview-size" style={body()}>{dimensions(info.size)}</Text>
      <Button testID="preview-resize" size="small" appearance="secondary" disabled={!info.canResize}
        label={copy("调整为 ", "Resize to ") + dimensions(next())} onPress={() => info.setSize(next())} />
    </View>
  );
}

function WindowPreview() {
  const { copy, body, row } = exampleStyles();
  const open = signal(false);
  const border = signal(true);
  const rounded = signal(true);
  const opacity = signal(68);
  const title = () => copy("透明窗体", "Transparent window");
  const tintLabel = () => copy("背景不透明度", "Background opacity");
  return (
    <View style={row}>
      <Button testID="window-preview-open" label={copy("打开透明窗体", "Open transparent window")}
        onPress={() => open.set(true)} />
      <CustomWindow id="preview" parent="main" title={title()} transparent shadow={false} closeOnEscape
        titleBarColor={token("card")}
        defaultPosition="parentCenter" defaultSize={previewSize} minSize={{ width: 380, height: 240 }}
        open={open()} onOpenChange={event => open.set(event.open)} tintOpacity={opacity() / 100}
        borderColor={token("primary")} borderWidth={border() ? 2 : 0} cornerRadius={rounded() ? 18 : 0}>
        <View style={{ flex: 1, padding: 18, justifyContent: "flex-end" }}>
          <View style={{ gap: 12, padding: 16, backgroundColor: token("card"), borderRadius: 10 }}>
            <PreviewSizeControl />
            <Text style={body()}>{tintLabel() + " · " + opacity() + "%"}</Text>
            <Slider testID="preview-opacity" accessibilityLabel={tintLabel()} value={opacity()}
              min={0} max={100} step={1} onChange={value => { if (typeof value === "number") opacity.set(value); }} />
            <View style={row}>
              <Toggle testID="preview-border" label={copy("边框", "Border")} pressed={border()} onPressedChange={border.set} />
              <Toggle testID="preview-radius" label={copy("圆角", "Rounded corners")} pressed={rounded()} onPressedChange={rounded.set} />
            </View>
          </View>
        </View>
      </CustomWindow>
    </View>
  );
}

export function PlatformExample(props: DemoProps = {}) {
  const { copy, panel, body, row } = exampleStyles();
  const info = useWindowInfo();
  const enabled = signal(false);
  const summary = () => copy("已完成 75%", "75% complete");
  return (
    <View style={panel()} testID="platform-example">
      {/* @demo */}
      <View style={row}>
        <Text style={body()}>{copy("窗口 ", "Window ") + dimensions(info.size)}</Text>
        <Text style={body()}>{copy("可用 ", "Available ") + dimensions(info.availableSize)}</Text>
        <If when={info.screenSource !== "viewport"}>
          <Text style={body()}>{copy("屏幕 ", "Screen ") + dimensions(info.screenSize)}</Text>
        </If>
        <Text style={body()}>{copy("缩放 ", "Scale ") + info.scaleFactor + "×"}</Text>
      </View>
      <If when={canMount("Window")}><WindowPreview /></If>
      {props.footer?.("CustomWindow")}
      {/* @demo */}
      <View style={row}>
        <Toggle testID="canvas-toggle" label={copy("启用画布", "Use canvas")} pressed={enabled()} onPressedChange={enabled.set} />
        <PlatformGate feature="Canvas" enabled={enabled()}
          fallback={<Text testID="canvas-text" style={body()}>{summary()}</Text>}
          render={() => (
            <Canvas testID="canvas-progress" accessible role="image" accessibilityLabel={summary()}
              style={{ width: 160, height: 16 }} draw={(cx, { width, height }) => {
                cx.fillStyle = token("muted");
                cx.fillRect(0, 0, width, height);
                cx.fillStyle = token("primary");
                cx.fillRect(0, 0, width * 0.75, height);
              }} />
          )} />
      </View>
      {props.footer?.("Canvas")}
    </View>
  );
}

export function ExperimentalExample() {
  const { copy, panel, body, row } = exampleStyles();
  const color = signal("#0284c7");
  return (
    <View style={panel()} testID="experimental-example">
      <ColorPicker value={color()} onChange={({ formatted }) => color.set(formatted)} style={row}>
        <Text style={body()}>{copy("标记色 · ", "Marker · ") + color()}</Text>
        {["#0284c7", "#be123c", "#15803d"].map((value) => (
          <ColorSwatch color={value} testID={"swatch-" + value.slice(1)} accessibilityLabel={value}
            style={{ width: 30, height: 30, borderRadius: 6 }}
            selectedStyle={{ borderWidth: 3, borderColor: token("foreground") }} />
        ))}
      </ColorPicker>
    </View>
  );
}
