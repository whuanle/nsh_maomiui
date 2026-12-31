import { GlassStudio } from "../../../cases/glass-studio";
import { signal, Text, token, View, type JSX } from "nsh";
import { macStyles } from "../../../examples/consumer/mac.styles";
import {
  captureContext, ContextBridge, TextField, ThemeProvider,
  Accordion, BottomNavigation, Button, Combobox, createForm, EmptyState, FileUpload, Form, FormField, NumberInput, RadioGroup,
  Select, Skeleton, Switch, Tabs, Toolbar, typography, useI18n, usePlatform, useTheme, type ButtonColor, type ButtonVariant,
} from "maomi-ui";
import { InputControlsExample, DateControlsExample } from "../../../cases/controls-input";
import { CommandExample, InteractionControlsExample, MediaControlsExample, SvgExample } from "../../../cases/controls-interaction";
import { VideoExample } from "../../../cases/video";
import { EditingExample, ExperimentalExample, PlatformExample, PlotExample } from "../../../cases/adapter-views";
import { DataSurfacesCase } from "../../../cases/data-surfaces";
import { OverlayWindowCase } from "../../../cases/overlay-window";
import { RouterExample } from "../../../cases/router";
import { MotionExample } from "../../../cases/motion";
import { GlassExample } from "../../../cases/glass";
import { KitsExample } from "../../../cases/kits";
import { WidgetsExample } from "../../../cases/widgets";
import { AdaptiveExample, GridExample, ActionsExample, TouchExample, TasksExample } from "./FrameworkExamples";
import type { ShowcaseGroup } from "./showcaseCatalog";

function exampleCopy() {
  const i18n = useI18n();
  return (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
}

function Panel(props: { children?: JSX.Element }) {
  const theme = useTheme();
  return (
    <View style={{ padding: theme.metrics.panel, gap: 12, backgroundColor: theme.tokens.base,
      borderWidth: 1, borderColor: theme.tokens.border, borderRadius: 8 }}>
      {props.children}
    </View>
  );
}

function ButtonExample() {
  const copy = exampleCopy();
  const colors = ["default", "primary", "danger", "pink", "purple"] as const;
  const extra = ["cyan", "red", "volcano", "orange", "gold", "yellow", "lime", "green", "blue", "geekblue", "magenta"] as const;
  const variants = ["solid", "outlined", "dashed", "filled", "text", "link"] as const;
  const last = signal<ButtonColor>("cyan");
  const label = (variant: ButtonVariant) => variant[0].toUpperCase() + variant.slice(1);
  const snippet = (color: ButtonColor, variant: ButtonVariant) =>
    `<Button color="${color}" variant="${variant}" label="${label(variant)}" />`;
  const code = signal(snippet("primary", "solid"));
  const tailwind = "h-10 rounded-full border-0 bg-indigo-600 px-6 hover:bg-indigo-700 active:bg-indigo-800";
  const row = (color: ButtonColor) => (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <Text style={{ ...typography.body, width: 70, color: token("muted-foreground") }}>{color}</Text>
      {variants.map(variant => (
        <Button color={color} variant={variant} label={label(variant)}
          accessibilityLabel={color + " " + variant} testID={"button-" + color + "-" + variant}
          onPress={() => code.set(snippet(color, variant))} />
      ))}
    </View>
  );
  return (
    <Panel>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <Text style={{ ...typography.subtitle, fontWeight: "600", color: token("foreground") }}>
          {copy("颜色与变体", "Colors and variants")}
        </Text>
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>{copy("末行颜色", "Last row")}</Text>
        <Select testID="button-palette" accessibilityLabel={copy("末行颜色", "Last row")} value={last()}
          items={extra.map(value => ({ value, title: value }))}
          onChange={value => { if (value) last.set(value as ButtonColor); }} />
      </View>
      <View testID="button-variants" style={{ gap: 8 }}>
        {colors.map(row)}
        {row(last())}
      </View>
      <Button label="Tailwind CSS" testID="button-tailwind" class={tailwind} labelClass="text-white font-bold"
        onPress={() => code.set(`<Button label="Tailwind CSS" class="${tailwind}" labelClass="text-white font-bold" />`)} />
      <Text testID="button-code" accessibilityLiveRegion="polite" style={{ ...typography.body, color: token("foreground") }}>
        {code()}
      </Text>
    </Panel>
  );
}

function FileUploadExample() {
  const copy = exampleCopy();
  const files = signal<File[]>([]);
  const compress = signal(false);
  const totalBytes = () => files().reduce((sum, file) => sum + file.size, 0);
  const count = signal(0);
  const mode = signal<"text" | "picture" | "picture-card" | "picture-circle">("picture");
  const retry = signal(true);
  return (
    <Panel>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {(["text", "picture", "picture-card", "picture-circle"] as const).map((type, index) => (
          <Button size="small" label={copy(["文件列表", "缩略图", "照片墙", "圆形照片"][index], type)}
            variant={mode() === type ? "solid" : "outlined"} selected={mode() === type} onPress={() => mode.set(type)} />
        ))}
      </View>
      <Switch testID="file-compress" label={copy("图片压缩", "Compress images")} checked={compress()} onChange={compress.set}
        description={copy("新添加的 JPEG 和 PNG 最长边 1280 像素，每张最多 512 KiB。", "New JPEG and PNG files · up to 1280 px and 512 KiB each.")} />
      <FileUpload testID="file-example" drag pastable listType={mode()} multiple maxFiles={3} maxSize={5 * 1024 * 1024}
        compress={compress() && { maxDimension: 1280, maxBytes: 512 * 1024 }}
        value={files()}
        onChange={next => { files.set(next); count.set(0); }} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <Button label={copy("生成上传表单", "Build upload form")} disabled={!files().length} onPress={() => {
          const body = new FormData();
          for (const file of files()) body.append("files", file);
          count.set(body.getAll("files").length);
        }} />
        <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: token("muted-foreground") }}>
          {count() ? copy("已加入表单 ", "Added to form · ") + count() : copy("已选择 ", "Selected · ") + files().length + " / 3"}
        </Text>
        {compress() && files().length ? (
          <Text style={{ ...typography.body, color: token("muted-foreground") }}>
            {copy("合计 ", "Total · ") + totalBytes() + " B"}
          </Text>
        ) : null}
      </View>
      <Text style={{ ...typography.subtitle, color: token("foreground") }}>
        {copy("模拟上传 · 首次失败后重试", "Simulated upload · retry after the first failure")}
      </Text>
      <FileUpload testID="file-retry" defaultValue={[new File(["Maomi UI"], "notes.txt")]}
        progress={{ variant: "steps", steps: 10 }} onUpload={async (_, { signal, reportProgress }) => {
          for (let n = 1; n <= 10; n++) {
            await new Promise(resolve => setTimeout(resolve, 180));
            if (signal.aborted) return;
            reportProgress(n * 10);
            if (n === 6 && retry()) { retry.set(false); throw new Error("Demo"); }
          }
        }} />
    </Panel>
  );
}

function FormExample() {
  const copy = exampleCopy();
  const form = createForm({ mode: "pickup", city: "Shanghai", count: 1 });
  const receipt = signal("");
  const cities = () => [
    { value: "Shanghai", title: copy("上海", "Shanghai") },
    { value: "Beijing", title: copy("北京", "Beijing") },
  ];
  return (
    <Panel>
      <Form form={form} accessibilityLabel={copy("配送信息", "Delivery")} testID="delivery-form"
        onFinish={values => receipt.set([values.mode, values.city, values.count].join(" · "))}>
        <View style={{ gap: 12, maxWidth: 420 }}>
          <FormField name="mode" label={copy("配送方式", "Delivery method")}>
            <RadioGroup orientation="horizontal"
              options={[{ value: "pickup", label: copy("自提", "Pick up") }, { value: "ship", label: copy("快递", "Ship") }]} />
          </FormField>
          <FormField name="city" label={copy("城市", "City")}
            rules={[{ required: true, message: copy("请选择城市", "Select a city") }]}>
            <Combobox testID="delivery-city" cleanable items={cities()} />
          </FormField>
          <FormField name="count" label={copy("数量", "Quantity")} rules={[
            { required: true, message: copy("请输入数量", "Enter a quantity") },
            { type: "integer", min: 1, max: 99, message: copy("数量应为 1 到 99 的整数", "Enter a whole number from 1 to 99") },
            { max: 20, warningOnly: true, message: copy("超过 20 件可能分批配送", "Orders over 20 may ship separately") },
          ]}>
            <NumberInput testID="delivery-count" />
          </FormField>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button label={copy("提交配送信息", "Submit delivery")} testID="delivery-submit"
              loading={form.submitting()} onPress={form.submit} />
            <Button label={copy("重置", "Reset")} variant="outlined" testID="delivery-reset"
              onPress={() => { form.resetFields(); receipt.set(""); }} />
          </View>
          <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: token("foreground") }}>
            {copy("提交结果 · ", "Submitted · ") + (receipt() || "—")}
          </Text>
        </View>
      </Form>
    </Panel>
  );
}

function BottomNavigationExample() {
  const copy = exampleCopy();
  const appearance = signal<"ios" | "android" | "standard">("ios");
  const unread = signal(true);
  const labels = () => ({
    home: copy("首页", "Home"), orders: copy("订单", "Orders"),
    inbox: copy("消息", "Inbox"), settings: copy("设置", "Settings"),
  });
  type Page = keyof ReturnType<typeof labels>;
  const active = signal<Page>("home");
  return (
    <Panel>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(["ios", "android", "standard"] as const).map(style => (
          <Button testID={"preview-" + style} size="small"
            label={style === "ios" ? "iOS" : style === "android" ? "Android" : copy("通用", "Standard")}
            appearance={appearance() === style ? "primary" : "secondary"}
            selected={appearance() === style} onPress={() => appearance.set(style)} />
        ))}
      </View>
      <View style={{ maxWidth: 430, borderRadius: 16, overflow: "hidden", borderWidth: 1,
        borderColor: token("border"), backgroundColor: token("background") }}>
        <View style={{ padding: 18, gap: 8, minHeight: 104, alignItems: "flex-start" }}>
          <Text testID="preview-page" style={{ ...typography.title, color: token("foreground"), fontWeight: "700" }}>
            {labels()[active()]}
          </Text>
          <Button testID="preview-read" size="small" appearance="secondary"
            label={unread() ? copy("全部已读", "Mark all as read") : copy("接收新消息", "Receive messages")}
            onPress={() => unread.set(!unread())} />
        </View>
        <BottomNavigation<Page> testID="preview-bottom" safeArea={false} appearance={appearance()}
          accessibilityLabel={copy("底部导航预览", "Bottom navigation preview")}
          value={active()} onValueChange={active.set}
          items={[
            { key: "home", label: labels().home, icon: "home", testID: "preview-home" },
            { key: "orders", label: labels().orders, icon: "orders", badge: unread() ? "" : null },
            { key: "inbox", label: labels().inbox, icon: "inbox", badge: unread() ? "3" : null, testID: "preview-inbox" },
            { key: "settings", label: labels().settings, icon: "settings" },
          ]} />
      </View>
    </Panel>
  );
}

function NavigationExample() {
  const copy = exampleCopy();
  const loading = signal("empty");
  const open = signal<readonly string[]>([]);
  return (
    <Panel>
      <Tabs testID="result-tabs" value={loading()} onValueChange={loading.set}
        accessibilityLabel={copy("结果状态", "Result state")}
        options={[{ key: "empty", label: copy("空结果", "Empty results") }, { key: "busy", label: copy("加载预览", "Loading preview") }]} />
      {loading() === "busy"
        ? <Skeleton testID="result-loading" count={3} shape="row" />
        : <EmptyState testID="result-empty" title={copy("无匹配记录", "No matches")}
            actionLabel={copy("预览加载状态", "Preview loading")} onAction={() => loading.set("busy")} />}
      <Toolbar testID="details-bar" accessibilityLabel={copy("说明操作", "Details actions")}
        items={[
          { id: "expand", label: copy("全部展开", "Expand all"), disabled: open().length === 2 },
          { id: "collapse", label: copy("全部收起", "Collapse all"), disabled: !open().length },
        ]} onAction={id => open.set(id === "expand" ? ["empty", "busy"] : [])} />
      <Accordion multiple openKeys={open()} onOpenChange={open.set} testID="result-details" options={[
        { key: "empty", title: "EmptyState", content: <Text style={{ color: token("foreground") }}>{copy("搜索完成，未找到记录。", "Search finished without matches.")}</Text> },
        { key: "busy", title: "Skeleton", content: <Text style={{ color: token("foreground") }}>{copy("请求处理期间显示占位行。", "Placeholder rows appear during the request.")}</Text> },
      ]} />
    </Panel>
  );
}

function EnvironmentExample() {
  const inherited = captureContext();
  const copy = exampleCopy();
  const mac = signal(true);
  const draft = signal("Maomi UI");
  const theme = useTheme();
  const i18n = useI18n();
  const platform = usePlatform();
  const style = () => ({ ...typography.body, color: theme.tokens.text });
  return (
    <Panel>
      <Text testID="environment-example" style={style()}>{"PlatformProvider · " + platform.os + " · " + platform.scaleFactor + "×"}</Text>
      <Text style={style()}>{"ThemeProvider · " + theme.appearance + " · " + theme.density + " · " + theme.motion}</Text>
      <Text style={style()}>{"I18nProvider · " + i18n.locale() + " · " + i18n.formatNumber(12345.67)}</Text>
      <ThemeProvider components={mac() && theme.appearance !== "highContrast" ? macStyles : {}}>
        <TextField testID="theme-draft" label={copy("项目名称", "Project name")} value={draft()} onChange={draft.set} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <Button testID="theme-local" label={mac() ? copy("恢复应用样式", "Use app styles") : copy("应用 macOS 样式", "Use macOS styles")}
            onPress={() => mac.set(!mac())} />
          <ContextBridge snapshot={inherited}>
            <Button testID="theme-inherited" appearance="secondary" label={copy("清空草稿", "Clear draft")}
              onPress={() => draft.set("")} />
          </ContextBridge>
        </View>
      </ThemeProvider>
    </Panel>
  );
}

// Construct just the selected view. Fixed-height hosts give the nested virtual list,
// table and split panels a finite viewport inside the playground's outer Scroll.
const examples = {
  adaptive: AdaptiveExample,
  grid: GridExample,
  actions: ActionsExample,
  touch: TouchExample,
  tasks: TasksExample,
  buttons: ButtonExample,
  form: FormExample,
  files: FileUploadExample,
  input: InputControlsExample,
  dates: DateControlsExample,
  navigation: NavigationExample,
  bottom: BottomNavigationExample,
  router: RouterExample,
  motion: MotionExample,
  glass: GlassExample,
  glassStudio: GlassStudio,
  widgets: WidgetsExample,
  kits: KitsExample,
  interaction: InteractionControlsExample,
  commands: CommandExample,
  overlays: () => <View style={{ height: 380 }}><OverlayWindowCase /></View>,
  media: MediaControlsExample,
  svg: SvgExample,
  video: VideoExample,
  layout: () => <View style={{ height: 548 }}><DataSurfacesCase initialMode="framework" /></View>,
  orders: (props: { openOrders?: () => void }) => {
    const copy = exampleCopy();
    return (
      <View style={{ alignItems: "flex-start" }}>
        <Button testID="playground-open-orders" label={copy("前往订单页", "Open Orders")} disabled={!props.openOrders} onPress={props.openOrders} />
      </View>
    );
  },
  environment: EnvironmentExample,
  editing: EditingExample,
  plot: PlotExample,
  platform: PlatformExample,
  experimental: ExperimentalExample,
} satisfies Record<Exclude<ShowcaseGroup["id"], "basics">, (props: { openOrders?: () => void }) => JSX.Element>;

export function ShowcaseExamples(props: { group: ShowcaseGroup; openOrders?: () => void; children?: JSX.Element }) {
  return () => {
    const id = props.group.id;
    if (id === "basics") return props.children;
    const Example = examples[id];
    return <Example openOrders={props.openOrders} />;
  };
}
