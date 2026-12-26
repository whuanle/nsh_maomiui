import { signal, Text, token, View, type JSX } from "nsh";
import {
  Accordion, BottomNavigation, Button, Combobox, EmptyState, Form, FormField, NumberInput, RadioGroup,
  Skeleton, Tabs, Toolbar, typography, useI18n, usePlatform, useTheme,
} from "../framework";
import { InputControlsExample, DateControlsExample } from "../../cases/controls-input";
import { CommandExample, InteractionControlsExample, MediaControlsExample } from "../../cases/controls-interaction";
import { EditingExample, ExperimentalExample, PlatformExample, PlotExample } from "../../cases/adapter-views";
import { DataSurfacesCase } from "../../cases/data-surfaces";
import { OverlayWindowCase } from "../../cases/overlay-window";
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

function FormExample() {
  const copy = exampleCopy();
  const mode = signal("pickup");
  const city = signal<string | null>("Shanghai");
  const count = signal<number | null>(1);
  const receipt = signal("");
  const cities = () => [
    { value: "Shanghai", title: copy("上海", "Shanghai") },
    { value: "Beijing", title: copy("北京", "Beijing") },
  ];
  const submit = () => receipt.set([mode(), city(), count()].join(" · "));
  return (
    <Panel>
      <Form accessibilityLabel={copy("配送信息", "Delivery")} testID="delivery-form"
        onSubmit={submit} validate={() => !!city() && !!count()} children={({ submit, submitting }) => (
          <View style={{ gap: 12, maxWidth: 420 }}>
            <FormField label={copy("配送方式", "Delivery method")} children={field => (
              <RadioGroup {...field} orientation="horizontal" value={mode()} onChange={mode.set}
                options={[{ value: "pickup", label: copy("自提", "Pick up") }, { value: "ship", label: copy("快递", "Ship") }]} />
            )} />
            <FormField label={copy("城市", "City")} errorMessage={city() ? undefined : copy("请选择城市", "Select a city")}
              children={field => (
                <Combobox {...field} testID="delivery-city" cleanable items={cities()} value={city()} onChange={city.set} />
              )} />
            <FormField label={copy("数量", "Quantity")} errorMessage={count() ? undefined : copy("请输入数量", "Enter a quantity")}
              children={field => (
                <NumberInput {...field} testID="delivery-count" min={1} max={99} value={count()} onChange={count.set} />
              )} />
            <Button label={copy("提交配送信息", "Submit delivery")} testID="delivery-submit"
              loading={submitting()} onPress={() => void submit()} />
            <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: token("foreground") }}>
              {copy("提交结果 · ", "Submitted · ") + (receipt() || "—")}
            </Text>
          </View>
        )} />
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
  const theme = useTheme();
  const i18n = useI18n();
  const platform = usePlatform();
  const style = () => ({ ...typography.body, color: theme.tokens.text });
  return (
    <Panel>
      <Text testID="environment-example" style={style()}>{"PlatformProvider · " + platform.os + " · " + platform.scaleFactor + "×"}</Text>
      <Text style={style()}>{"ThemeProvider · " + theme.appearance + " · " + theme.density + " · " + theme.motion}</Text>
      <Text style={style()}>{"I18nProvider · " + i18n.locale() + " · " + i18n.formatNumber(12345.67)}</Text>
    </Panel>
  );
}

// Construct just the selected view. Fixed-height hosts give the nested virtual list,
// table and split panels a finite viewport inside the playground's outer Scroll.
const examples = {
  form: FormExample,
  input: InputControlsExample,
  dates: DateControlsExample,
  navigation: NavigationExample,
  bottom: BottomNavigationExample,
  interaction: InteractionControlsExample,
  commands: CommandExample,
  overlays: () => <View style={{ height: 380 }}><OverlayWindowCase /></View>,
  media: MediaControlsExample,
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
