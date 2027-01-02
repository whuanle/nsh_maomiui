import * as css from "./theme-components.css.ts";
import { computed, Text, View } from "nsh";
import { Button, Select, Switch, Toggle, styleChain, stylePart, useI18n, type ThemeAppearance } from "maomi-ui";
import { colorSlots, dimensions, kindOf, partsFor, shadows, sizeSlots, targets, weights,
  type ColorSlot, type Dimension, type PartStyle, type Target } from "../../cases/theme-components";
import { baseRadius, inheritedPart, colors, partStyle, updateOverride } from "../../cases/theme-project";
import { palette, resolveColor } from "../../cases/project-theme";
import type { useThemeSession } from "./theme-session";
import { familyTitle, targetTitle } from "./theme-styles";
import { help, Measure, Swatches } from "./theme-inputs";

const partNames: Record<string, string> = {
  class: "主体", labelClass: "标签", descriptionClass: "说明", countClass: "计数", errorClass: "错误提示",
  titleClass: "标题", backdropClass: "遮罩", footerClass: "底部", confirmButtonClass: "确认按钮", cancelButtonClass: "取消按钮",
  itemClass: "选项", inputClass: "输入框", clearButtonClass: "清空按钮", clearLabelClass: "清空文字",
  triggerClass: "触发器", arrowClass: "箭头", popupClass: "浮层", searchClass: "搜索框", controlsClass: "操作区",
  incrementButtonClass: "增加按钮", decrementButtonClass: "减少按钮", cellClass: "单元格", groupClass: "分组", caretClass: "光标",
  rangeClass: "填充进度", indicatorClass: "指示器", markClass: "标记", trackClass: "轨道", thumbClass: "滑块", valueClass: "数值",
  headerClass: "头部", bodyClass: "内容", triggerLabelClass: "触发器文字", segmentClass: "时间段", separatorClass: "分隔符",
  controlClass: "控件", messageClass: "消息", requiredClass: "必填标记", dropClass: "拖放区", dotClass: "圆点",
  imageClass: "图片", fallbackClass: "占位内容", overflowClass: "剩余项", overflowLabelClass: "剩余数量",
  actionClass: "操作按钮", actionLabelClass: "操作文字", iconClass: "图标", summaryClass: "摘要", pageSizeClass: "每页数量",
  panelClass: "面板", headerLabelClass: "表头文字", rowClass: "数据行", oddRowClass: "交替行", contentClass: "内容区",
  shortcutClass: "快捷键", searchBarClass: "搜索栏", listClass: "列表", grabberClass: "拖动条", badgeClass: "徽标",
  closeClass: "关闭按钮", loadingClass: "加载提示", progressClass: "进度", monthClass: "月份", calendarClass: "日历",
  captionClass: "表格标题", resetButtonClass: "重置按钮", resetLabelClass: "重置文字", actionsClass: "操作区", lineClass: "分隔线",
  statusClass: "状态文字", handleClass: "拖动区域", handleThumbClass: "拖动手柄", sidebarClass: "侧栏", detailClass: "详情",
  masterClass: "主栏", draggingClass: "拖动中", overClass: "拖入时", cancelClass: "取消按钮", buttonClass: "操作按钮",
  tintClass: "着色层", titleBarClass: "标题栏", badgeLabelClass: "徽标文字", subtitleClass: "副标题",
};
const paintNames: Record<ColorSlot, string> = {
  background: "背景色", text: "文字色", borderColor: "边框色", hover: "悬停背景", active: "按下背景",
  disabled: "禁用背景", focus: "聚焦边框", selected: "选中背景", checked: "勾选背景", pressed: "开启背景",
};
const metricNames: Record<Dimension, string> = {
  radius: "圆角", borderWidth: "边框宽度", fontSize: "字号", paddingX: "水平内边距",
};
const human = (s: string) => s.replace(/Class$/, "").replace(/([A-Z])/g, " $1").toLowerCase();
const quick = ["Button", "TextField", "Dialog"] as const;

export function ComponentEditor(props: {
  session: ReturnType<typeof useThemeSession>;
  live: boolean;
  mode: ThemeAppearance;
  onMenuChange?: (open: boolean) => void;
}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const { session } = props;
  const { project, selection, edit } = session;
  const { target, part, slot, current, follow } = selection;
  const design = () => project().design;
  const selected = () => partStyle(project(), target(), part());
  const modified = (name: Target) => Object.keys(design().overrides[name] ?? {}).length > 0;
  const changes = computed(() => targets.filter(modified));
  const color = () => palette(project(), props.mode === "dark" ? "dark" : "light");
  const family = () => stylePart(target(), part())?.family;
  const inherited = (): PartStyle => inheritedPart(project(), target(), part());
  const source = () => styleChain(design().style)?.at(-1)?.label ?? "Maomi";
  const paint = () => selected()[slot()];
  const familyValue = () => inherited()[slot()];
  const reference = () => paint()?.startsWith("var(--") ? paint()!.slice(6, -1) : null;
  const slots = computed(() => colorSlots(target(), part()));
  const sizes = computed(() => sizeSlots(target(), part()));
  const textOnly = () => kindOf(target(), part()) === "text";
  function choose(name: Target | null) {
    if (!name) return;
    if (props.live && name !== current()) follow.set(false);
    session.selectTarget(name);
  }
  function change<K extends keyof PartStyle>(key: K, value?: PartStyle[K]) {
    const next = updateOverride(project(), target(), part(), { [key]: value });
    edit(next, value === undefined ? "" : [target(), part(), key].join("."));
  }
  function initialPaint() {
    if (familyValue()) return resolveColor(familyValue()!, color());
    switch (slot()) {
      case "text": return color()(target() === "Button" ? "primary-foreground" : "foreground");
      case "borderColor": return color()("border");
      case "focus": return color()("ring");
      case "disabled": return color()("muted");
      case "hover": return color()("accent");
      case "background":
        return color()(target() === "Button" || part() === "indicatorClass" ? "primary"
          : part() === "trackClass" ? "secondary" : "card");
      default: return color()("primary");
    }
  }
  const value = (name: Dimension) => selected()[name] ?? inherited()[name] ?? ({
    radius: baseRadius(project(), target(), part()), fontSize: design().fontSize, borderWidth: design().border, paddingX: 12,
  })[name];
  const title = (name: string) => t(partNames[name] ?? human(name), name === "class" ? "Surface" : human(name));
  const note = (local: boolean) => local ? t("已覆盖", "Custom") : t("跟随组件", "Default");

  return <View style={css.editor}>
    <View style={css.row}>
      {quick.map(name => <Toggle label={name} testID={"theme-target-" + name} size="small" pressed={target() === name}
        class="px-2!" onPressedChange={() => choose(name)} />)}
      <View style={css.grow}>
        <Select<Target> testID="theme-target" size="small" triggerClass="w-full min-w-0!" searchable searchTestID="theme-target-search"
          searchPlaceholder={t("搜索组件", "Find component")} accessibilityLabel={t("选择组件", "Choose component")}
          value={quick.some(name => name === target()) ? null : target()} placeholder={t("全部组件", "All") + " · " + targets.length}
          items={targets.map(value => ({ value, title: targetTitle(value) }))} onOpenChange={props.onMenuChange} onChange={choose} />
      </View>
    </View>
    <View style={css.tools}>
      <If when={props.live}>
        <Switch testID="theme-follow" size="small" label={t("跟随示例", "Follow page")} checked={follow()}
          onChange={enabled => { follow.set(enabled); if (enabled) session.showExample(current()); }} />
      </If>
      <If when={!!changes().length}>
        <Select<Target> testID="theme-modified" triggerClass="min-w-[110px]!" size="small" value={null}
          placeholder={t("已修改", "Edited") + " · " + changes().length} accessibilityLabel={t("已修改组件", "Edited components")}
          items={changes().map(value => ({ value, title: targetTitle(value) }))} onOpenChange={props.onMenuChange} onChange={choose} />
      </If>
      <Button testID="theme-target-reset" label={t("重置组件", "Reset component")} size="small" appearance="subtle"
        disabled={!modified(target())} onPress={() => edit(updateOverride(project(), target()))} />
    </View>
    <View style={css.tools}>
      <Text testID="theme-style-source" style={help()}>{source() + (family() ?
        "  ›  " + familyTitle(family()!, i18n.locale().startsWith("zh")) : "") + "  ›  " + targetTitle(target())}</Text>
      <If when={!!family()}>
        <Button testID="theme-edit-family" size="small" appearance="subtle" label={t("编辑同族", "Edit family")}
          onPress={() => { selection.family.set(family()!); selection.section.set("style"); }} />
      </If>
    </View>
    <If when={props.mode === "highContrast"}>
      <Text style={help()}>{t("高对比度使用固定配色，切回浅色或深色可预览覆盖。", "Return to light or dark to preview component overrides.")}</Text>
    </If>
    <View style={css.row}>
      <View style={css.grow}>
        <Select testID="theme-part-select" size="small" triggerClass="w-full min-w-0!" value={part()}
          accessibilityLabel={t("组件部位", "Part")} items={partsFor(target()).map(value => ({ value, title: title(value) }))}
          onOpenChange={props.onMenuChange} onChange={v => v && session.selectPart(v)} />
      </View>
      <View style={css.grow}>
        <Select<ColorSlot> testID="theme-property" size="small" triggerClass="w-full min-w-0!" value={slot()}
          accessibilityLabel={t("属性与状态", "Property and state")}
          items={slots().map(value => ({ value, title: t(paintNames[value], human(value)) }))}
          onOpenChange={props.onMenuChange} onChange={v => v && slot.set(v)} />
      </View>
      <Button testID="theme-clear-color" label={t("清除", "Clear")} size="small" appearance="secondary"
        disabled={!paint()} onPress={() => change(slot())} />
    </View>
    <View style={css.row}>
      <View style={css.grow}>
        <Select testID="theme-reference" value={reference()} triggerClass="w-full min-w-0!" size="small"
          accessibilityLabel={t("关联色彩变量", "Bind color token")} placeholder={t("关联色彩变量", "Bind color token")}
          items={colors.map(value => ({ value, title: value }))} onOpenChange={props.onMenuChange}
          onChange={v => v && change(slot(), "var(--" + v + ")")} />
      </View>
      <Text testID="theme-inherits" style={help()}>{targetTitle(target()) + " · " + (reference() ? t("已关联", "Linked") : note(!!paint()))}</Text>
    </View>
    <If when={!!familyValue()}>
      <Text testID="theme-family-color" style={help()}>{t("组件族", "Family") + "  " + familyValue()
        + (paint() ? "  →  " + paint() : t(" · 已继承", " · Inherited"))}</Text>
    </If>
    <Swatches id="theme-part" alpha value={paint() ? resolveColor(paint()!, color()) : initialPaint()}
      set={value => change(slot(), value)} />
    <View style={css.group()}>
      {sizes().map(key => <Measure id={key === "radius" ? "theme-override" : "theme-local-" + key}
        name={t(metricNames[key], human(key)) + " · " + (inherited()[key] !== undefined
          ? t("组件族 ", "Family ") + inherited()[key] + (selected()[key] !== undefined ? " → " + selected()[key] : "")
          : note(selected()[key] !== undefined))}
        min={dimensions[key][0]} max={dimensions[key][1]} value={value(key)} set={n => change(key, n)} reset={() => change(key)} />)}
      <If when={sizes().includes("fontSize")}>
        <View style={css.row}>
          <Text style={help()}>{t("字重", "Weight")}</Text>
          {weights.map(value => <Toggle size="small" label={value} pressed={selected().weight === value}
            onPressedChange={checked => change("weight", checked ? value : undefined)} />)}
        </View>
      </If>
      <If when={!textOnly()}>
        <View style={css.row}>
          <Text style={help()}>{t("阴影", "Shadow")}</Text>
          {shadows.map((value, i) => <Toggle testID={"theme-shadow-" + value} size="small"
            label={t(["无", "小", "中", "大"][i], value)} pressed={selected().shadow === value}
            onPressedChange={checked => change("shadow", checked ? value : undefined)} />)}
        </View>
      </If>
    </View>
  </View>;
}
