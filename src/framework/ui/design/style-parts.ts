import type { ComponentStyles } from "./component-styles";
import { signal } from "nsh";

export const styleFamilies = [
  "fields", "actions", "segments", "choices", "tracks", "thumbs", "menus",
  "options", "panels", "rows", "feedback", "cards", "badges",
] as const;
export type StyleFamily = typeof styleFamilies[number];
export interface StylePart { kind: StylePartKind; family?: StyleFamily }
const part = (kind: StylePartKind, family?: StyleFamily): StylePart => ({ kind, family });

// The first part is the component's main surface. Use the actual style slots:
// a Select paints its trigger, a Switch its track, and a Table its rows.
export type StylePartKind = "box" | "control" | "input" | "text" | "option" | "check" | "toggle";
type Slots<K extends keyof ComponentStyles> = Extract<keyof Exclude<NonNullable<ComponentStyles[K]>, Function>, "class" | `${string}Class`>;
const builtins = {
  Button: { class: part("control", "actions"), labelClass: part("text") },
  TextField: { class: part("input", "fields"), labelClass: part("text"), descriptionClass: part("text"), countClass: part("text"),
    errorClass: part("text") },
  Dialog: { class: part("box", "panels"), titleClass: part("text"), descriptionClass: part("text"), backdropClass: part("box"),
    footerClass: part("box"), confirmButtonClass: part("control", "actions"), cancelButtonClass: part("control", "actions") },
  Link: { class: part("control"), labelClass: part("text") },
  Toggle: { class: part("toggle", "segments"), labelClass: part("text"), errorClass: part("text") },
  ToggleGroup: { itemClass: part("toggle", "segments"), class: part("box"), labelClass: part("text"), errorClass: part("text") },
  TextArea: { class: part("input", "fields"), labelClass: part("text"), descriptionClass: part("text"), countClass: part("text"),
    errorClass: part("text") },
  SearchBox: { inputClass: part("input", "fields"), labelClass: part("text"), clearButtonClass: part("control"),
    clearLabelClass: part("text") },
  Select: { triggerClass: part("box", "fields"), labelClass: part("text"), arrowClass: part("text"), popupClass: part("box", "menus"),
    itemClass: part("option", "options"), searchClass: part("input"), clearButtonClass: part("control"), errorClass: part("text"),
    groupClass: part("text"), listClass: part("box") },
  Combobox: { inputClass: part("input", "fields"), popupClass: part("box", "menus"), itemClass: part("option", "options"),
    footerClass: part("box"), clearButtonClass: part("control"), errorClass: part("text"), groupClass: part("text"),
    listClass: part("box") },
  NumberInput: { inputClass: part("input", "fields"), incrementButtonClass: part("control"), decrementButtonClass: part("control"),
    controlsClass: part("box"), errorClass: part("text") },
  OtpInput: { cellClass: part("input", "fields"), groupClass: part("box"), caretClass: part("box"), errorClass: part("text") },
  Checkbox: { indicatorClass: part("check", "choices"), markClass: part("text"), labelClass: part("text"), class: part("control"),
    errorClass: part("text") },
  Radio: { indicatorClass: part("box", "choices"), markClass: part("box"), labelClass: part("text"), class: part("control") },
  RadioGroup: { itemClass: part("control"), indicatorClass: part("box", "choices"), markClass: part("box"), labelClass: part("text"),
    errorClass: part("text") },
  Switch: { trackClass: part("check", "choices"), thumbClass: part("box", "thumbs"), labelClass: part("text"), class: part("control"),
    errorClass: part("text"), loadingClass: part("text") },
  Slider: { indicatorClass: part("box", "tracks"), rangeClass: part("box"), trackClass: part("box"),
    thumbClass: part("box", "thumbs"), markClass: part("box"), valueClass: part("text"), errorClass: part("text") },
  Progress: { indicatorClass: part("box"), trackClass: part("box", "tracks"), labelClass: part("text") },
  Calendar: { class: part("box", "cards"), itemClass: part("option", "options"), labelClass: part("text"), headerClass: part("box"),
    bodyClass: part("box"), errorClass: part("text"), monthClass: part("box"), rowClass: part("box") },
  DatePicker: { triggerClass: part("box", "fields"), triggerLabelClass: part("text"), popupClass: part("box", "menus"),
    itemClass: part("option", "options"), labelClass: part("text"), arrowClass: part("text"), bodyClass: part("box"),
    calendarClass: part("box"), clearButtonClass: part("control"), errorClass: part("text"), headerClass: part("box"),
    monthClass: part("box"), rowClass: part("box") },
  TimeField: { class: part("box", "fields"), segmentClass: part("input"), separatorClass: part("text"), errorClass: part("text") },
  FormField: { controlClass: part("box"), labelClass: part("text"), messageClass: part("text"), requiredClass: part("text") },
  FileUpload: { triggerClass: part("control", "actions"), itemClass: part("box", "rows"), dropClass: part("box", "cards"),
    errorClass: part("text") },
  Badge: { class: part("box", "badges"), labelClass: part("text"), dotClass: part("box") },
  Avatar: { class: part("box", "badges"), fallbackClass: part("text"), imageClass: part("box") },
  AvatarGroup: { itemClass: part("box", "badges"), overflowClass: part("box"), overflowLabelClass: part("text") },
  Skeleton: { itemClass: part("box", "cards"), class: part("box") },
  EmptyState: { class: part("box", "feedback"), titleClass: part("text"), descriptionClass: part("text"),
    actionClass: part("control", "actions"), actionLabelClass: part("text") },
  Message: { class: part("box", "feedback"), labelClass: part("text"), iconClass: part("text") },
  Notify: { class: part("box", "feedback"), titleClass: part("text"), descriptionClass: part("text"),
    actionClass: part("control", "actions"), actionLabelClass: part("text"), closeClass: part("control"), iconClass: part("box"),
    progressClass: part("box") },
  Toast: { class: part("box", "feedback"), titleClass: part("text"), descriptionClass: part("text"),
    actionClass: part("control", "actions"), actionLabelClass: part("text") },
  Tabs: { itemClass: part("option", "segments"), labelClass: part("text"), indicatorClass: part("box"), class: part("box") },
  Toolbar: { itemClass: part("control", "segments"), labelClass: part("text"), class: part("box") },
  Pagination: { itemClass: part("option", "segments"), summaryClass: part("text"), pageSizeClass: part("box") },
  Accordion: { itemClass: part("box", "rows"), triggerClass: part("control"), labelClass: part("text"), panelClass: part("box") },
  Tree: { itemClass: part("option", "rows"), labelClass: part("text") },
  Table: { class: part("box", "cards"), headerClass: part("box"), headerLabelClass: part("text"), rowClass: part("box", "rows"),
    oddRowClass: part("box"), cellClass: part("box"), labelClass: part("text"), footerClass: part("box"), captionClass: part("text") },
  List: { class: part("box", "cards"), contentClass: part("box") },
  Menu: { class: part("box", "menus"), itemClass: part("control", "options"), labelClass: part("text"), shortcutClass: part("text"),
    triggerClass: part("control") },
  ContextMenu: { class: part("box", "menus"), itemClass: part("control", "options"), labelClass: part("text"),
    shortcutClass: part("text"), triggerClass: part("control") },
  Command: { class: part("box", "menus"), itemClass: part("option", "options"), searchClass: part("input"),
    searchBarClass: part("box"), listClass: part("box"), groupClass: part("text"), separatorClass: part("box") },
  Popover: { class: part("box", "panels"), triggerClass: part("box") },
  HoverCard: { class: part("box", "panels"), triggerClass: part("box") },
  Tooltip: { class: part("box", "panels"), labelClass: part("text") },
  Sheet: { class: part("box", "panels"), titleClass: part("text"), backdropClass: part("box"), footerClass: part("box"),
    grabberClass: part("box") },
  BottomSheet: { class: part("box", "panels"), titleClass: part("text"), backdropClass: part("box"), footerClass: part("box"),
    grabberClass: part("box") },
  BottomNavigation: { itemClass: part("option", "segments"), labelClass: part("text"), indicatorClass: part("box"),
    badgeClass: part("box", "badges"), badgeLabelClass: part("text") },
  WindowTitleBar: { class: part("box"), titleClass: part("text"), subtitleClass: part("text"), controlClass: part("control") },
  FilterBar: { class: part("box"), resetButtonClass: part("control", "actions"), resetLabelClass: part("text") },
  Inspector: { class: part("box", "cards"), titleClass: part("text"), actionsClass: part("box") },
  Collapsible: { triggerClass: part("control", "rows"), labelClass: part("text"), indicatorClass: part("text"),
    contentClass: part("box"), class: part("box") },
  Separator: { lineClass: part("box"), class: part("box") },
  DataTable: { class: part("box", "cards") },
  ToastStack: { itemClass: part("box", "feedback"), titleClass: part("text"), descriptionClass: part("text"),
    actionClass: part("control", "actions"), actionLabelClass: part("text"), class: part("box") },
  TaskCenterView: { itemClass: part("box", "rows"), labelClass: part("text"), statusClass: part("text"), class: part("box") },
  ResizablePanelGroup: { handleThumbClass: part("box"), handleClass: part("box"), class: part("box") },
  SplitView: { sidebarClass: part("box"), contentClass: part("box"), detailClass: part("box"), handleClass: part("box"),
    handleThumbClass: part("box"), class: part("box") },
  MasterDetail: { masterClass: part("box"), detailClass: part("box"), class: part("box") },
  Scaffold: { contentClass: part("box"), class: part("box") },
  Draggable: { draggingClass: part("box"), class: part("box") },
  DropZone: { overClass: part("box"), class: part("box") },
  ActionSheet: { class: part("box", "panels"), itemClass: part("control", "options"), cancelClass: part("control"),
    titleClass: part("text"),
    backdropClass: part("box"), footerClass: part("box"), grabberClass: part("box") },
  PullToRefresh: { buttonClass: part("control", "actions"), errorClass: part("text"), contentClass: part("box"), class: part("box") },
  CustomWindow: { class: part("box"), controlClass: part("control"), subtitleClass: part("text"), tintClass: part("box"),
    titleBarClass: part("box"), titleClass: part("text") },
} as const satisfies { [K in keyof ComponentStyles]?: Partial<Record<Slots<K>, StylePart>> };

export type BuiltinStyleTarget = keyof typeof builtins;
export type StyleTarget = BuiltinStyleTarget | `custom:${string}`;
type Parts = Readonly<Record<string, StylePart>>;
const components = new Map<string, Parts>(Object.entries(builtins));
const names = Object.keys(builtins) as StyleTarget[];
export const styleTargets: readonly StyleTarget[] = names;
const revision = signal(0);
export const isStyleTarget = (name: string): name is StyleTarget => components.has(name);
export function styleParts(target: StyleTarget) {
  revision();
  return Object.keys(components.get(target) ?? {});
}
export function stylePart(target: StyleTarget, slot: string): StylePart | undefined {
  const parts = components.get(target);
  return parts && Object.hasOwn(parts, slot) ? parts[slot] : undefined;
}
export function familyMembers(family: StyleFamily) {
  revision();
  return names.flatMap(target => styleParts(target)
    .filter(slot => stylePart(target, slot)?.family === family).map(slot => ({ target, slot })));
}

/** Project a shared surface rule onto the slots owned by this family. */
export function familyStyles(family: StyleFamily,
  rule: string | ((props: Readonly<object>, target: StyleTarget, slot: string) => string | undefined),
): ComponentStyles {
  const groups = new Map<StyleTarget, string[]>();
  for (const { target, slot } of familyMembers(family)) {
    const slots = groups.get(target) ?? [];
    slots.push(slot);
    groups.set(target, slots);
  }
  const sheet: Record<string, unknown> = {};
  for (const [target, slots] of groups) {
    const render = (props: object) => Object.fromEntries(slots.map(slot =>
      [slot, typeof rule === "string" ? rule : rule(props, target, slot)]));
    sheet[target] = typeof rule === "string" ? render({}) : render;
  }
  return sheet as ComponentStyles;
}

/** Register once at application startup. Only expose slots the component actually forwards. */
export function registerStyleComponent<K extends string>(
  component: { styleKey: `custom:${string}`; styleSlots: readonly K[] },
  parts: Partial<Record<NoInfer<K>, StylePart>>,
) {
  const key = component.styleKey;
  if (!/^custom:[\w.-]{1,110}$/.test(key) || components.has(key) || !Object.keys(parts).length)
    throw Error("Invalid or duplicate component " + key);
  const declared: Record<string, StylePart> = {};
  for (const [slot, entry] of Object.entries(parts) as [K, StylePart][]) {
    if (!component.styleSlots.includes(slot) || !/^(class|\w+Class)$/.test(slot)
      || !["box","text","control","input","check","toggle","option"].includes(entry.kind)
      || (entry.family !== undefined && !styleFamilies.includes(entry.family))) throw Error("Invalid style part " + slot);
    declared[slot] = { ...entry };
  }
  components.set(key, declared);
  names.push(key);
  revision.update(n => n + 1);
  return () => {
    if (components.get(key) !== declared) return;
    components.delete(key);
    names.splice(names.indexOf(key), 1);
    revision.update(n => n + 1);
  };
}
