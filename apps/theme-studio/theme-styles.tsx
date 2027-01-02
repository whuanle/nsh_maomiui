import * as css from "./theme-styles.css.ts";
import { computed, Text, View, type JSX } from "nsh";
import { Button, componentStyles, defineStyledComponent, familyMembers, isStyleTarget, registerStyleComponent,
  Select, styleChain, styleFamilies, Switch, TextField, Toggle, useI18n, useStyleTrace, useTheme,
  type StyleFamily, type StyleReference, type TailwindProps, type ThemeAppearance } from "maomi-ui";
import { dimensions, shadows } from "../../cases/theme-components";
import { colors, familyKeys, partStyle, radius, switchStyle, updateFamily, type FamilyStyle } from "../../cases/theme-project";
import { palette, ProjectTheme } from "../../cases/project-theme";
import { help, Measure } from "./theme-inputs";
import type { useThemeSession } from "./theme-session";

const names: Record<StyleFamily, [string, string]> = {
  fields: ["输入控件", "Inputs"], actions: ["操作按钮", "Buttons"], segments: ["分段选项", "Segments"],
  choices: ["选择标记", "Indicators"], tracks: ["进度轨道", "Tracks"], thumbs: ["滑块", "Thumbs"],
  menus: ["菜单面板", "Menu surfaces"], options: ["菜单选项", "Options"], panels: ["浮层与弹窗", "Overlays"],
  rows: ["数据行", "Rows"], feedback: ["消息反馈", "Feedback"], cards: ["分组与卡片", "Groups & cards"],
  badges: ["徽标与头像", "Badges & avatars"],
};
export const familyTitle = (value: StyleFamily, zh: boolean) => names[value][zh ? 0 : 1];
export const targetTitle = (name: string) => name.replace(/^custom:/, "");

// This is an application component. Its frame can inherit the cards family and
// its title can be styled separately, with no special handling by the editor.
type GroupProps = TailwindProps & { titleClass?: string; title: string; children?: JSX.Element };
const SettingsGroup = defineStyledComponent<GroupProps>("SettingsGroup", ["titleClass"], p => {
  return <View testID="style-sample" class={"gap-2 rounded-[12px] border border-border bg-background p-3 " + (p.class ?? "")}>
    <Text class={"text-[13px] leading-[18px] text-foreground font-semibold " + (p.titleClass ?? "")}>{p.title}</Text>
    {p.children}
  </View>;
});
registerStyleComponent(SettingsGroup, { class: { kind: "box", family: "cards" }, titleClass: { kind: "text" } });

type Session = ReturnType<typeof useThemeSession>;
interface StyleProps { session: Session; mode: ThemeAppearance; live?: boolean; reduced?: boolean; onMenuChange?: (open: boolean) => void }
function Sample(props: StyleProps) {
  const i18n = useI18n();
  const theme = useTheme();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const { title, saved, sync, rate } = props.session.sample;
  const trace = useStyleTrace("TextField", { type: "text" });
  const layers = computed(() => trace().filter(layer => layer.rule?.class).map(layer =>
    layer.layer === "family:fields" ? t("输入控件", "Inputs") : layer.layer === "project:overrides" ? "TextField"
      : layer.layer === "project:defaults" ? t("项目", "Project") : styleChain(props.session.project().design.style)?.find(style => style.id === layer.layer)?.label ?? layer.layer));
  return <SettingsGroup title={t("工作空间", "Workspace") + (saved() === title() ? "" : "  •")}>
    <View style={css.row}>
      <View style={css.fill}>
        <TextField testID="style-sample-input" value={title()} onChange={title.set}
          label={theme.hasKit("material") ? t("名称", "Name") : undefined} accessibilityLabel={t("名称", "Name")} />
      </View>
      <View style={css.fill}>
        <Select testID="style-sample-select" value={rate()} triggerClass="min-w-0 w-full" onOpenChange={props.onMenuChange}
          accessibilityLabel={t("同步频率", "Sync frequency")} onChange={v => v && rate.set(v)}
          items={[{ value: "auto", title: t("自动同步", "Automatic") }, { value: "hour", title: t("每小时", "Hourly") }]} />
      </View>
    </View>
    <View style={css.between}>
      <Switch size="small" testID="style-sample-switch" label={t("云端备份", "Back up")} checked={sync()} onChange={sync.set} />
      <View style={css.row}>
        <Button size="small" appearance="secondary" testID="style-sample-reset" label={t("还原", "Revert")} onPress={() => title.set(saved())} />
        <Button size="small" testID="style-sample-apply" label={t("应用", "Apply")} onPress={() => saved.set(title())} />
      </View>
    </View>
    <Text testID="style-sample-trace" style={help()}>{t("输入框来源  ", "Input  ") + ["Maomi", ...layers()].join("  ›  ")}</Text>
  </SettingsGroup>;
}

export function MissingStyle(props: { session: Session }) {
  const lang = useI18n();
  const design = () => props.session.project().design;
  const missing = computed(() => {
    const ref = design().style;
    return [...(ref && !styleChain(ref) ? [ref.id + " v" + ref.version] : []),
      ...Object.keys(design().overrides).filter(name => !isStyleTarget(name))];
  });
  return <If when={!!missing().length}>
    <Text testID="theme-unavailable" style={css.warning()}>{(lang.locale().startsWith("zh")
      ? "扩展未安装，暂用默认外观。已保留配置 · " : "Missing extensions. Previewing defaults with settings preserved · ") + missing().join(", ")}</Text>
  </If>;
}

export function StyleEditor(props: StyleProps) {
  const i18n = useI18n();
  const zh = () => i18n.locale().startsWith("zh");
  const t = (chinese: string, en: string) => zh() ? chinese : en;
  const { session } = props;
  const { project, selection, edit } = session;
  const { family } = selection;
  const design = () => project().design;
  const active = (item: StyleReference) => (design().style?.id ?? "maomi") === item.id && (design().style?.version ?? 1) === item.version;
  const chain = computed(() => styleChain(design().style)?.map(item => item.label).join("  ›  ") ?? "Maomi");
  const members = computed(() => familyMembers(family()));
  const rule = (): FamilyStyle => design().families?.[family()] ?? {};
  const changed = () => Object.keys(rule()).length > 0;
  const exceptions = computed(() => members().filter(({ target, slot }) => familyKeys.some(key =>
    rule()[key] !== undefined && partStyle(project(), target, slot)[key] !== undefined)));
  const color = (name: string) => palette(project(), props.mode)(name);
  const swatch = (value?: string) => value?.startsWith("var(--") ? color(value.slice(6, -1)) : value ?? color("card");
  function change(key: keyof FamilyStyle, value?: FamilyStyle[keyof FamilyStyle]) {
    edit(updateFamily(project(), family(), { [key]: value }), value === undefined ? "" : family() + "." + key);
  }
  function pill(enabled: boolean) {
    const next = { ...design() };
    if (enabled) next.primaryPill = true;
    else delete next.primaryPill;
    edit({ ...project(), design: next });
  }
  return <View style={css.stack}>
    <View style={css.group}>
      <View style={css.between}>
        <Text style={css.heading()}>{t("基础风格", "Base style")}</Text>
        <Text testID="theme-style-chain" style={css.hint()}>{chain()}</Text>
      </View>
      <View style={css.tiles}>
        {componentStyles().map(item => <Toggle size="small" variant={active(item) ? "solid" : "outlined"}
          class="w-[32%]! px-1!" testID={"theme-style-" + item.id + (item.version === 1 ? "" : "-v" + item.version)}
          label={item.label + (item.version === 1 ? "" : " v" + item.version)} pressed={active(item)}
          onPressedChange={() => edit(switchStyle(project(), item))} />)}
      </View>
      <Text style={css.hint()}>{props.mode === "highContrast" ? t("高对比度下暂停风格，切回浅色或深色可预览。", "Styles pause in high contrast.")
        : t("只切换外观，保留配色、密度和单独修改。", "Keeps palette, density and local changes.")}</Text>
    </View>
    <ProjectTheme project={project()} mode={props.mode} reduced={props.reduced} scoped={!props.live}>
      <Sample {...props} />
    </ProjectTheme>
    <View style={css.between}>
      <Switch size="small" label={t("胶囊主按钮", "Pill primary buttons")} testID="theme-pill" checked={!!design().primaryPill} onChange={pill} />
      <Button appearance="subtle" size="small" label={t("编辑示例卡片", "Edit sample card")} testID="theme-edit-sample"
        onPress={() => { selection.follow.set(false); session.selectTarget(SettingsGroup.styleKey); selection.section.set("override"); }} />
    </View>
    <View style={css.rule()}>
      <View style={css.row}>
        <Text style={css.heading()}>{t("组件族", "Family")}</Text>
        <View style={css.fill}>
          <Select<StyleFamily> testID="theme-family" triggerClass="w-full min-w-0" size="small" value={family()} onOpenChange={props.onMenuChange}
            items={styleFamilies.map(value => ({ value, title: familyTitle(value, zh()) }))} onChange={v => v && family.set(v)} />
        </View>
        <Button size="small" appearance="secondary" testID="theme-family-reset" label={t("恢复继承", "Inherit")}
          disabled={!changed()} onPress={() => edit(updateFamily(project(), family()))} />
      </View>
      <Text testID="theme-family-members" style={css.hint()}>{[...new Set(members().map(m => targetTitle(m.target)))].join(" · ")}</Text>
      <If when={!!exceptions().length}>
        <Text testID="theme-family-exceptions" style={css.warning()}>{t("已有单独设置  ", "Local overrides  ")
          + exceptions().map(m => targetTitle(m.target) + "." + m.slot).join(", ")}</Text>
      </If>
      {(["radius", "borderWidth"] as const).map(key => <Measure id={"theme-family-" + key}
        name={(key === "radius" ? t("圆角", "Radius") : t("边框宽度", "Border width"))
          + (rule()[key] === undefined ? t(" · 各自继承", " · Inherited") : t(" · 统一设置", " · Shared"))}
        value={rule()[key] ?? (key === "radius" ? radius(project()) : design().border)} max={dimensions[key][1]}
        set={value => change(key, value)} reset={() => change(key)} />)}
      <View style={css.row}>
        <Text style={help()}>{t("阴影", "Shadow")}</Text>
        {shadows.map((value, i) => <Toggle testID={"theme-family-shadow-" + value} size="small"
          label={t(["无", "小", "中", "大"][i], value)} pressed={rule().shadow === value}
          onPressedChange={checked => change("shadow", checked ? value : undefined)} />)}
      </View>
      {(["background", "borderColor"] as const).map(key => <View style={css.row}>
        <Text style={css.hint()}>{key === "background" ? t("背景色", "Fill") : t("边框色", "Stroke")}</Text>
        <View style={{ width: 16, height: 16, borderRadius: 5, backgroundColor: swatch(rule()[key]),
          borderColor: color("input"), borderWidth: 1 }} />
        <View style={css.fill}>
          <Select testID={"theme-family-" + key} value={rule()[key]?.startsWith("var(--") ? rule()[key]!.slice(6, -1) : null} size="small"
            triggerClass="w-full min-w-0" placeholder={rule()[key] ?? t("跟随风格", "Inherited")} onOpenChange={props.onMenuChange}
            items={colors.map(value => ({ value, title: value }))} onChange={v => v && change(key, "var(--" + v + ")")} />
        </View>
        <Button label="↺" testID={"theme-family-" + key + "-reset"} size="small" variant="text"
          disabled={!rule()[key]} onPress={() => change(key)} />
      </View>)}
    </View>
  </View>;
}
