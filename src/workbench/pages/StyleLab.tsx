import { signal, type JSX } from "nsh";
import {
  Accordion, Badge, Button, Calendar, Checkbox, Combobox, Command, DatePicker, EmptyState, Message, Notify, NumberInput,
  FileUpload, OtpInput, Pagination, Progress, Radio, RadioGroup, SearchBox, Tree,
  Select, Slider, Switch, Table, Tabs, Text, TextArea, TextField, TimeField, Toggle, ToggleGroup, Toolbar,
  View, useI18n, type ComponentColor, type ControlSize,
} from "../../framework";

type Settings<V extends string> = {
  color: ComponentColor;
  variant: V;
  size: ControlSize;
  class: string;
};
type Copy = (zh: string, en: string) => string;
type Example = {
  name: string;
  variants: readonly string[];
  part: string;
  rootExample: string;
  partExample: string;
  render: (settings: Settings<string>, part: () => string, copy: Copy) => JSX.Element;
};

// Keep each preview mounted when its class, variant or size changes.
function example<const V extends string>(name: string, variants: readonly V[], part: string,
  rootExample: string, partExample: string,
  render: (settings: Settings<V>, part: () => string, copy: Copy) => JSX.Element): Example {
  return { name, variants, part, rootExample, partExample,
    render: (settings, slot, copy) => render(settings as Settings<V>, slot, copy) };
}

const fields = ["outlined", "filled", "borderless", "underlined"] as const;
const choices = ["filled", "solid", "outlined", "default"] as const;
const toggles = ["solid", "outlined", "filled", "text"] as const;
const accent = "text-indigo-700 dark:text-indigo-300 font-bold";
const pill = "rounded-full px-5";
const bold = "font-bold";
const rounded = "rounded-xl";
const panel = "rounded-xl bg-secondary p-2";
const items = [{ value: "web", title: "Web" }, { value: "desktop", title: "Desktop" }];
const options = items.map(({ value, title }) => ({ value, label: title }));
// NSH Web can lose JSX spread props in render callbacks. Bind the live settings explicitly.
const examples = [
  example("Badge", ["filled", "solid", "outlined", "dashed", "dot"], "labelClass", "h-7 rounded-md px-4", bold,
    (p, part, t) => <View class="flex-row"><Badge class={p.class} color={p.color} size={p.size} variant={p.variant}
      label={t("已发布", "Published")} labelClass={part()} testID="lab-badge" /></View>),
  example("Button", ["solid", "outlined", "dashed", "filled", "text", "link"], "labelClass", pill, bold,
    (p, part, t) => {
      const count = signal(0);
      return <Button class={p.class} color={p.color} size={p.size} variant={p.variant}
        label={t("保存 ", "Save ") + count()} labelClass={part()} onPress={() => count.update(n => n + 1)} />;
    }),
  example("Checkbox", choices, "labelClass", pill, bold,
    (p, part, t) => <Checkbox class={p.class} color={p.color} size={p.size} variant={p.variant}
      defaultChecked label={t("同步设置", "Sync settings")} labelClass={part()} />),
  example("Switch", [], "labelClass", panel, accent,
    (p, part, t) => <Switch class={p.class} color={p.color} size={p.size}
      defaultChecked label={t("接收通知", "Notifications")} labelClass={part()} />),
  example("Radio", choices, "labelClass", pill, bold,
    (p, part) => {
      const selected = signal("web");
      return <View class="flex-row flex-wrap gap-2">{options.map(item => (
        <Radio class={p.class} color={p.color} size={p.size} variant={p.variant}
          name="preview-platform" label={item.label} value={item.value}
          checked={selected() === item.value} onChange={selected.set} labelClass={part()} />
      ))}</View>;
    }),
  example("RadioGroup", choices, "itemClass", "gap-4", pill,
    (p, part) => <RadioGroup class={p.class} color={p.color} size={p.size} variant={p.variant}
      orientation="horizontal" options={options} defaultValue="web" itemClass={part()} />),
  example("TextField", fields, "labelClass", "h-11 rounded-xl px-4", accent,
    (p, part, t) => <TextField class={p.class} color={p.color} size={p.size} variant={p.variant}
      testID="lab-field" label={t("项目名称", "Project")} labelClass={part()}
      defaultValue="Maomi UI" maxLength={40} showCount />),
  example("TextArea", fields, "labelClass", rounded, accent,
    (p, part, t) => <TextArea class={p.class} color={p.color} size={p.size} variant={p.variant}
      label={t("发布说明", "Release notes")} labelClass={part()}
      defaultValue={t("优化组件外观", "Updated component styles")} maxLength={120} showCount />),
  example("SearchBox", fields, "inputClass", "gap-3", pill,
    (p, part, t) => {
      const query = signal("Maomi");
      return <SearchBox class={p.class} color={p.color} size={p.size} variant={p.variant}
        label={t("搜索", "Search")} clearLabel={t("清空", "Clear")}
        query={query()} onQueryChange={query.set} inputClass={part()} />;
    }),
  example("Select", fields, "triggerClass", "max-w-xs", "h-11 rounded-full px-5",
    (p, part) => <Select class={p.class} color={p.color} size={p.size} variant={p.variant}
      items={items} defaultValue="web" accessibilityLabel="Platform" triggerClass={part()} />),
  example("Combobox", fields, "inputClass", "max-w-xs", "font-bold px-4",
    (p, part) => <Combobox class={p.class} color={p.color} size={p.size} variant={p.variant}
      items={items} defaultValue="web" accessibilityLabel="Platform" inputClass={part()} />),
  example("NumberInput", fields, "inputClass", rounded, bold,
    (p, part) => <NumberInput class={p.class} color={p.color} size={p.size} variant={p.variant}
      min={0} defaultValue={12} accessibilityLabel="Count" inputClass={part()} />),
  example("FileUpload", ["outlined", "solid", "dashed", "filled", "text", "link"], "triggerClass", panel, pill,
    (p, part) => <FileUpload class={p.class} color={p.color} size={p.size} variant={p.variant}
      triggerClass={part()} />),
  example("TimeField", fields, "segmentClass", rounded, accent,
    (p, part) => <TimeField class={p.class} color={p.color} size={p.size} variant={p.variant}
      defaultValue="09:30" accessibilityLabel="Time" segmentClass={part()} />),
  example("DatePicker", fields, "triggerClass", "max-w-xs", rounded,
    (p, part) => <DatePicker class={p.class} color={p.color} size={p.size} variant={p.variant}
      defaultValue="2026-06-18" accessibilityLabel="Date" triggerClass={part()} />),
  example("Calendar", fields, "itemClass", "p-3 rounded-xl", "rounded-full",
    (p, part) => <Calendar class={p.class} color={p.color} size={p.size} variant={p.variant}
      defaultValue="2026-06-18" accessibilityLabel="Calendar" itemClass={part()} />),
  example("OtpInput", fields, "cellClass", "gap-5", "rounded-full font-bold",
    (p, part) => <OtpInput class={p.class} color={p.color} size={p.size} variant={p.variant}
      defaultValue="12" length={4} accessibilityLabel="PIN" cellClass={part()} />),
  example("Toggle", toggles, "labelClass", pill, bold,
    (p, part, t) => <Toggle class={p.class} color={p.color} size={p.size} variant={p.variant}
      defaultPressed label={t("收藏", "Favorite")} labelClass={part()} />),
  example("ToggleGroup", toggles, "itemClass", "gap-3", pill,
    (p, part) => <ToggleGroup class={p.class} color={p.color} size={p.size} variant={p.variant}
      options={options} defaultValue="desktop" itemClass={part()} />),
  example("Slider", [], "thumbClass", "px-4", "h-5 w-5 rounded-md",
    (p, part) => <Slider class={p.class} color={p.color} size={p.size}
      defaultValue={65} accessibilityLabel="Volume" showValue thumbClass={part()} />),
  example("Progress", ["steps", "line"], "indicatorClass", "rounded-full", "bg-emerald-600 dark:bg-emerald-300",
    (p, part) => <Progress class={p.class} color={p.color} size={p.size} variant={p.variant}
      value={70} steps={10} showPercent indicatorClass={part()} />),
  example("Tabs", ["line", "segmented", "solid", "filled"], "labelClass", "gap-4", bold,
    (p, part) => {
      const value = signal("web");
      return <Tabs class={p.class} color={p.color} size={p.size} variant={p.variant}
        labelClass={part()} options={items.map(i => ({ key: i.value, label: i.title }))}
        value={value()} onValueChange={value.set} />;
    }),
  example("Toolbar", ["filled", "outlined", "text"], "itemClass", "gap-3 p-2", pill,
    (p, part) => {
      const value = signal("web");
      return <Toolbar class={p.class} color={p.color} size={p.size} variant={p.variant}
        itemClass={part()} items={items.map(i => ({ id: i.value, label: i.title, pressed: i.value === value() }))}
        onValueChange={id => value.set(id)} />;
    }),
  example("Accordion", ["outlined", "filled", "plain"], "labelClass", rounded, accent,
    (p, part, t) => <Accordion class={p.class} color={p.color} size={p.size} variant={p.variant}
      labelClass={part()} defaultOpenKeys={["targets"]} options={[
      { key: "targets", title: t("构建目标", "Build targets"), content: <Text class="text-foreground">Web · Desktop</Text> },
    ]} />),
  example("Message", ["filled", "outlined", "solid"], "labelClass", pill, bold,
    (p, part, t) => <Message class={p.class} color={p.color} size={p.size} variant={p.variant}
      type="success" content={t("已保存更改", "Changes saved")} labelClass={part()} />),
  example("EmptyState", ["outlined", "filled", "plain"], "titleClass", "rounded-xl border-dashed", "text-base font-bold",
    (p, part, t) => <EmptyState class={p.class} color={p.color} size={p.size} variant={p.variant}
      titleClass={part()} title={t("没有匹配的记录", "No records found")}
      description={t("请尝试其他关键词", "Try another keyword")} />),
  example("Notify", ["outlined", "filled", "solid"], "titleClass", "rounded-xl p-4", "text-base font-bold",
    (p, part, t) => <Notify class={p.class} color={p.color} size={p.size} variant={p.variant}
      title={t("构建完成", "Build complete")} titleClass={part()} description="Web · Desktop" />),
  example("Pagination", [], "itemClass", "gap-3", "rounded-full",
    (p, part) => {
      const page = signal(1);
      return <Pagination class={p.class} color={p.color} size={p.size}
        page={page()} pageCount={3} onPageChange={page.set} itemClass={part()} />;
    }),
  example("Command", [], "searchClass", rounded, bold,
    (p, part, t) => {
      const action = signal("");
      return <Command class={p.class} color={p.color} size={p.size}
        autoFocus={false} searchClass={part()} onSelect={action.set}
        items={items.map(i => ({ id: i.value, label: i.title }))}
        footer={<Text class="text-muted-foreground">{action() || t("选择目标平台", "Choose a platform")}</Text>} />;
    }),
  example("Table", ["striped", "bordered", "plain"], "headerClass", "rounded-lg overflow-hidden", "bg-secondary",
    (p, part, t) => <Table class={p.class} color={p.color} size={p.size} variant={p.variant}
      headerClass={part()} columns={[{ key: "platform", title: t("平台", "Platform") },
      { key: "count", title: t("用户数", "Users"), align: "end" }]}
      rows={[{ id: "1", cells: ["Web", 208] }, { id: "2", cells: ["Desktop", 126] }]} />),
  example("Tree", [], "itemClass", panel, "rounded-md px-2",
    (p, part, t) => <Tree class={p.class} color={p.color} size={p.size}
      itemClass={part()} defaultExpandedKeys={["platforms"]} defaultSelectedKey="web"
      style={{ height: 140 }} items={[{ id: "platforms", label: t("发布目标", "Targets"),
        children: options.map(i => ({ id: i.value, label: i.label })) }]} />),
];

const colors: ComponentColor[] = ["primary", "default", "danger", "pink", "purple", "cyan", "green", "blue",
  "red", "volcano", "orange", "gold", "yellow", "lime", "geekblue", "magenta"];
const sizes: ControlSize[] = ["small", "medium", "large"];

export function styleTarget(names: readonly string[]) {
  return names.find(name => examples.some(item => item.name === name)) ?? "Badge";
}

export function StyleLab(props: { initial: string }) {
  const i18n = useI18n();
  const copy: Copy = (zh, en) => i18n.locale().startsWith("zh") ? zh : en;
  const current = signal(examples.find(x => x.name === props.initial) ?? examples[0]);
  const color = signal<ComponentColor>("purple");
  const size = signal<ControlSize>("medium");
  const variant = signal(current().variants[0]);
  const root = signal("");
  const part = signal("");
  const rootDraft = signal("");
  const partDraft = signal("");
  const apply = () => { root.set(rootDraft().trim()); part.set(partDraft().trim()); };
  const loadClasses = (outer = "", inner = "") => {
    rootDraft.set(outer);
    partDraft.set(inner);
    apply();
  };
  const preview = () => current().render({
    get color() { return color(); },
    get size() { return size(); },
    get variant() { return variant(); },
    get class() { return root(); },
  }, part, copy);
  const attrs = () => [
    ["color", color()], ["variant", variant()], ["size", size()], ["class", root()], [current().part, part()],
  ].filter(([, value]) => value).map(([key, value]) =>
    key + "=" + (value.includes('"') ? "{" + JSON.stringify(value) + "}" : JSON.stringify(value))).join(" ");
  return (
    <View testID="style-lab" class="gap-3 rounded-xl bg-card border border-border p-4">
      <View class="flex-row flex-wrap items-center gap-2">
        <Select testID="lab-component" accessibilityLabel={copy("预览组件", "Preview component")} value={current().name}
          items={examples.map(x => ({ value: x.name, title: x.name }))}
          onChange={name => {
            const next = examples.find(x => x.name === name);
            if (next) { loadClasses(); variant.set(next.variants[0]); current.set(next); }
          }} />
        <Select testID="lab-color" accessibilityLabel="color" value={color()} items={colors.map(c => ({ value: c, title: c }))}
          onChange={value => { if (value) color.set(value); }} />
        <ToggleGroup testID="lab-size" accessibilityLabel="size" value={size()} allowDeselect={false}
          options={sizes.map(value => ({ value, label: value }))} onValueChange={value => { if (value) size.set(value); }} />
      </View>
      {current().variants.length ? <View class="flex-row flex-wrap gap-2">
        {current().variants.map(v => <Button size="small" label={v} testID={"lab-variant-" + v}
          selected={variant() === v} color={variant() === v ? color() : "default"}
          variant={variant() === v ? "solid" : "outlined"} onPress={() => variant.set(v)} />)}
      </View> : null}
      <View testID="lab-preview" class="py-4 px-3 rounded-lg bg-background items-center justify-center">
        <View class="w-full max-w-sm">{preview}</View>
      </View>
      <View class="flex-row flex-wrap items-end gap-2">
        <View style={{ flex: 1, minWidth: 180 }}>
          <TextField label="Tailwind CSS · class" testID="lab-root" placeholder={current().rootExample}
            value={rootDraft()} onChange={rootDraft.set} submitBehavior="submit" onSubmit={apply} />
        </View>
        <View style={{ flex: 1, minWidth: 180 }}>
          <TextField label={current().part} testID="lab-part" placeholder={current().partExample}
            value={partDraft()} onChange={partDraft.set} submitBehavior="submit" onSubmit={apply} />
        </View>
        <Button testID="lab-submit" label={copy("应用", "Apply")} onPress={apply} />
        <Button testID="lab-apply" variant="filled" label={copy("套用示例", "Apply example")}
          onPress={() => loadClasses(current().rootExample, current().partExample)} />
        <Button testID="lab-reset" variant="text" label={copy("清空类名", "Clear classes")} onPress={() => loadClasses()} />
      </View>
      <View selectable><Text testID="lab-code" class="text-sm text-foreground">{attrs()}</Text></View>
    </View>
  );
}
