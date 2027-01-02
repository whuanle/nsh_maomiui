import { Text, token, View } from "nsh";
import { Button as BaseButton } from "nsh/base";
import type { ComponentStyles } from "./component-styles";
import { controlSymbol } from "./control-symbol";
import type { BuiltinStyleTarget } from "./style-parts";
import type { StyleContextValues, StyleRadii } from "./style-registry";
import type { ComponentTemplates } from "./templates";
import type { ControlSize } from "./variants";

export const fluentPalette = {
  light: {
    background: "#f3f3f3", foreground: "#1b1b1b", card: "#fbfbfb", "card-foreground": "var(--foreground)",
    popover: "#f9f9f9", "popover-foreground": "var(--foreground)", secondary: "#fdfdfd", "secondary-foreground": "var(--foreground)",
    primary: "#005fb8", "primary-foreground": "#ffffff", ring: "var(--primary)",
    muted: "#eeeeee", "muted-foreground": "#606060", accent: "#e7e7e7", "accent-foreground": "var(--foreground)",
    border: "#e3e3e3", input: "#dedede", destructive: "#c42b1c", "destructive-foreground": "#ffffff",
    "chart-1": "#005fb8", "chart-2": "#0f766e", "chart-3": "#744da9", "chart-4": "#a44900", "chart-5": "#b14672",
  },
  dark: {
    background: "#202020", foreground: "#ffffff", card: "#2b2b2b", "card-foreground": "var(--foreground)",
    popover: "#2c2c2c", "popover-foreground": "var(--foreground)", secondary: "#383838", "secondary-foreground": "var(--foreground)",
    primary: "#60cdff", "primary-foreground": "#000000", ring: "var(--primary)",
    muted: "#323232", "muted-foreground": "#cecece", accent: "#404040", "accent-foreground": "var(--foreground)",
    border: "#3c3c3c", input: "#444444", destructive: "#ff99a4", "destructive-foreground": "#000000",
    "chart-1": "#60cdff", "chart-2": "#60d5ba", "chart-3": "#cfacff", "chart-4": "#ffb974", "chart-5": "#ff99c8",
  },
};

const overlayRadius = { class: 8 };
const popupRadius = { popupClass: 8, itemClass: 3 };
const menuRadius = { class: 8, itemClass: 4 };
export const fluentRadii: StyleRadii = {
  Dialog: overlayRadius, Sheet: overlayRadius, BottomSheet: overlayRadius, ActionSheet: overlayRadius,
  Popover: overlayRadius, HoverCard: overlayRadius, Tooltip: { class: 4 }, Command: menuRadius,
  Menu: menuRadius, ContextMenu: menuRadius, Select: popupRadius, Combobox: popupRadius, DatePicker: { popupClass: 8 },
  Toast: overlayRadius, ToastStack: { itemClass: 8 }, Notify: overlayRadius, Message: { class: 4 },
  Calendar: overlayRadius, Inspector: overlayRadius, List: overlayRadius, DataTable: overlayRadius,
  Table: { class: 8, rowClass: 4 }, Tree: { itemClass: 4 }, Accordion: { class: 4 },
  TaskCenterView: { itemClass: 4 }, Checkbox: { indicatorClass: 4 }, CustomWindow: overlayRadius,
  WindowTitleBar: { controlClass: 0 },
};

// Standard and compact follow WinUI's common control and Compact.xaml metrics.
// Small/large and comfortable are the corresponding Maomi sizing options.
const heights = {
  compact: { small: 24, medium: 24, large: 32 },
  standard: { small: 28, medium: 32, large: 40 },
  comfortable: { small: 32, medium: 40, large: 44 },
};
const body = "text-[14px] leading-[20px]";
const caption = "text-[12px] leading-[16px]";
const strong = body + " font-semibold";
const title = "text-[20px] leading-[28px] font-semibold";
const keyboard = "focus-visible:outline-2 focus-visible:outline-foreground";
const surface = "bg-card border border-border";
const popup = "bg-popover border border-border shadow-lg";
const subtle = "hover:bg-accent active:bg-muted";
const selection = "hover:bg-muted selected:bg-accent focus:bg-accent disabled:opacity-50";
const option = "rounded-[4px] " + selection;
const backdrop = "bg-[#0000004d]";
const circle = "rounded-full";
const heightClass = (n: number) => "h-[" + n + "px]";
const type = (size?: ControlSize) => size === "small" ? caption : body;
const arrowSpace = 32;
const clearSpace = 24;
type Field = { size?: ControlSize; variant?: string; color?: string; disabled?: boolean; invalid?: boolean; errorMessage?: string };
const plain = (p: Field) => !p.color && !p.variant && !p.invalid && !p.errorMessage;

export function fluentComponents({ appearance, density, radius }: StyleContextValues) {
  const dark = appearance === "dark";
  const rounded = "rounded-[" + radius + "px]";
  const height = (size: ControlSize = "medium") => heightClass(heights[density][size]);
  const neutral = "bg-secondary border border-border shadow-none " +
    (dark ? "border-b-[#292929] hover:bg-[#404040] active:bg-[#343434]" :
      "border-b-[#cecece] hover:bg-[#f6f6f6] active:bg-[#efefef]") + " active:border-b-border";
  const buttonFocus = keyboard + " focus-visible:border-border";
  const action = "border border-[#ffffff14] border-b-[#00000033] shadow-none hover:opacity-90 active:opacity-80";
  const icon = rounded + " " + subtle + " " + keyboard;
  const fieldBorder = dark ? "border-b-[#9a9a9a] hover:bg-[#414141] focus:bg-[#1f1f1f]" :
    "border-b-[#868686] hover:bg-[#f6f6f6] focus:bg-[#ffffff]";
  // Only the bottom edge gains weight, keeping the edit surface and text position stable.
  const focused = "focus:border-b-2 focus:border-b-primary focus-visible:outline-0 focus-visible:border-input focus-visible:border-b-primary";
  const field = (p: Field) => {
    if (p.variant === "underlined") return "";
    if (!plain(p)) return rounded;
    if (p.disabled) return rounded + " shadow-none bg-muted border-border";
    return [rounded, "bg-secondary border border-input shadow-none", fieldBorder, focused].join(" ");
  };
  const editor = (p: Field, multiline = false) =>
    [multiline ? "" : height(p.size), type(p.size), "px-[10px]", field(p)].join(" ");
  const feedback = { labelClass: body, errorClass: caption };
  const fieldLabels = { ...feedback, descriptionClass: caption + " text-muted-foreground", countClass: caption };
  const row = heightClass(density === "compact" ? 28 : density === "comfortable" ? 40 : 34);
  const choices = { popupClass: popup + " p-[4px]", itemClass: [row, body, "group/option px-[11px]", selection].join(" "),
    groupClass: caption + " font-semibold" };
  const disabledFill = dark ? "bg-[#ffffff29]" : "bg-[#00000037]";
  const menu = { class: popup + " p-[4px]", itemClass: [row, option, "px-[10px]"].join(" "),
    labelClass: body, shortcutClass: caption + " text-muted-foreground" };
  const radio = { indicatorClass: "size-5 rounded-full border border-muted-foreground checked:border-primary",
    markClass: "size-3 rounded-full", labelClass: body };
  const notice = { class: popup + " p-4", titleClass: strong, descriptionClass: body, actionClass: icon, actionLabelClass: body };
  const sheet = { class: popup, titleClass: title, backdropClass: backdrop,
    grabberClass: "rounded-full bg-muted-foreground", footerClass: "border-t border-border bg-background gap-2" };
  return {
    Button: p => {
      const secondary = !p.color && !p.variant && p.appearance === "secondary";
      const solid = p.variant === "solid" || (!p.variant && !secondary && p.appearance !== "subtle");
      const disabled = p.disabled || p.loading;
      let fill = "";
      if (disabled) fill = solid ? disabledFill + " border-transparent" : "bg-muted border-border";
      else if (secondary) fill = neutral;
      else if (solid) fill = action;
      else if (!p.variant || p.variant === "text") fill = subtle;
      const disabledInk = solid ? (dark ? "text-[#ffffff87]" : "text-[#ffffff]") : "text-muted-foreground opacity-60";
      return {
        class: [height(p.size), rounded, p.size === "small" ? "px-2" : "px-[11px]", "gap-2 shadow-none", buttonFocus, fill].join(" "),
        labelClass: [type(p.size), "font-normal", disabled ? disabledInk : ""].join(" "),
      };
    },
    Link: { class: icon + " px-1", labelClass: body + " hover:underline" },
    Toggle: p => ({ class: [height(p.size), rounded, buttonFocus,
      !p.variant && !p.color ? neutral + " pressed:bg-primary pressed:border-transparent" : ""].join(" "),
      labelClass: type(p.size) + " font-normal" }),
    ToggleGroup: { class: "gap-1", itemClass: rounded, labelClass: body },
    TextField: p => ({ ...fieldLabels, class: editor(p, p.multiline) + (p.type === "search" ? " pe-8" : "") }),
    TextArea: p => ({ ...fieldLabels, class: editor(p, true) }),
    SearchBox: p => ({ inputClass: field(p), labelClass: body, clearButtonClass: icon, clearLabelClass: body }),
    Select: p => ({
      ...choices,
      triggerClass: [height(p.size), "px-[11px]", p.variant === "underlined" ? "" : rounded,
        plain(p) ? p.disabled ? "bg-muted border-border opacity-60" : neutral : ""].join(" "),
      labelClass: type(p.size) + " font-normal", clearButtonClass: "size-6 " + icon, searchClass: editor({ size: p.size }),
    }),
    Combobox: p => ({
      ...choices,
      inputClass: editor(p) + (p.suffix != null ? "" : " pe-[" + (arrowSpace + (p.cleanable ? clearSpace : 0) + 4) + "px]"),
      clearButtonClass: p.suffix == null ? "size-6 ms-[-" + (arrowSpace + clearSpace) + "px] me-8 " + icon : "",
      footerClass: "border-t border-border p-2",
    }),
    NumberInput: p => ({ inputClass: editor(p), controlsClass: "gap-1", incrementButtonClass: icon, decrementButtonClass: icon }),
    OtpInput: p => ({ cellClass: field(p) + " " + strong, groupClass: "gap-2", caretClass: "bg-primary" }),
    Checkbox: p => ({ ...feedback, class: keyboard + " gap-2", indicatorClass: "size-5 border " +
      (p.variant || p.color || p.indeterminate ? "" : "border-muted-foreground checked:border-primary"),
      markClass: "text-[14px] leading-[18px] font-medium" }),
    Radio: p => ({ ...radio, class: keyboard, indicatorClass: p.variant || p.color ? "size-5 rounded-full" : radio.indicatorClass }),
    RadioGroup: { itemClass: keyboard + " gap-2", labelClass: body, errorClass: caption },
    Switch: p => {
      const disabled = p.disabled || p.loading;
      const track = disabled ? "checked:bg-muted-foreground checked:border-muted-foreground" : "checked:bg-primary checked:border-primary";
      return {
        class: "group/switch gap-[10px] " + keyboard,
        trackClass: circle + (p.color ? "" : " bg-transparent border-muted-foreground " + track),
        thumbClass: [circle, p.color ? "" : "bg-muted-foreground checked:bg-primary-foreground",
          disabled ? "" : "group-hover/switch:size-[14px] group-hover/switch:m-[-1px] " +
            "group-active/switch:w-[17px] group-active/switch:h-[14px] group-active/switch:mx-[-2.5px] group-active/switch:my-[-1px]"].join(" "),
        labelClass: body, loadingClass: caption, errorClass: caption,
      };
    },
    Slider: p => ({ indicatorClass: "bg-muted-foreground rounded-full " + (p.orientation === "vertical" ? "w-1" : "h-1"),
      rangeClass: circle, thumbClass: "size-[18px] rounded-full border-[3px] shadow-sm " +
        (p.color ? "" : "border-secondary bg-primary hover:border-2 active:border-4 focus-visible:bg-primary"),
      markClass: circle, valueClass: caption, errorClass: caption }),
    Progress: { trackClass: "rounded-full h-1 bg-input", indicatorClass: "rounded-full h-1", labelClass: body },
    Calendar: { class: surface + " p-2", headerClass: "mb-1", bodyClass: "gap-1", itemClass: "rounded-full " + selection,
      labelClass: body, monthClass: strong, errorClass: caption },
    DatePicker: p => ({ triggerClass: [height(p.size), rounded, plain(p) ? neutral : ""].join(" "),
      triggerLabelClass: type(p.size), popupClass: popup + " p-1", itemClass: option, labelClass: body, errorClass: caption }),
    TimeField: p => ({ class: height(p.size) + " " + field(p), segmentClass: rounded + " focus:bg-primary focus:text-primary-foreground",
      separatorClass: body + " text-muted-foreground", errorClass: caption }),
    FormField: { labelClass: body, messageClass: caption, requiredClass: "text-destructive" },
    FileUpload: { triggerClass: rounded, itemClass: option, dropClass: "rounded-[8px] border border-dashed border-input bg-card", errorClass: caption },
    Badge: { class: "rounded-full px-[6px]", labelClass: caption + " font-semibold", dotClass: circle },
    Avatar: { class: circle, fallbackClass: strong },
    AvatarGroup: { itemClass: "rounded-full border-2 border-card", overflowClass: "rounded-full bg-muted", overflowLabelClass: caption },
    Skeleton: { itemClass: "rounded-[4px] bg-muted" },
    EmptyState: { class: "rounded-[8px] gap-2", titleClass: title, descriptionClass: body, actionClass: rounded, actionLabelClass: body },
    Message: { class: "border border-border px-4 py-3", labelClass: body, iconClass: strong },
    Notify: notice, Toast: notice,
    Tabs: p => {
      if (p.variant && p.variant !== "segmented") return { itemClass: rounded, labelClass: body, indicatorClass: rounded };
      const edge = p.orientation === "vertical" ? "border-s-[3px] selected:border-s-primary" : "border-b-[3px] selected:border-b-primary";
      return { class: "bg-transparent p-0 gap-1", itemClass: "border-transparent hover:bg-muted " + edge,
        labelClass: body, indicatorClass: "bg-transparent border-0" };
    },
    Toolbar: { class: surface + " rounded-[8px] p-1 gap-1", itemClass: icon, labelClass: body },
    Pagination: { itemClass: option, summaryClass: caption, pageSizeClass: rounded },
    Accordion: { class: surface, triggerClass: "px-4 py-3 " + subtle, labelClass: body, panelClass: "bg-background border-t border-border" },
    Tree: { itemClass: selection + " min-h-[32px]", labelClass: body },
    Table: { headerClass: "bg-background", headerLabelClass: strong, rowClass: selection, footerClass: "bg-muted" },
    List: { contentClass: "gap-[2px] py-1" },
    Menu: menu, ContextMenu: menu,
    Command: { class: popup, itemClass: option, searchClass: body, searchBarClass: "border-b border-border",
      listClass: "p-1", groupClass: caption + " font-semibold", separatorClass: "bg-border" },
    Dialog: { class: "bg-card border border-border shadow-xl p-6 overflow-hidden", titleClass: title,
      descriptionClass: body + " text-foreground", backdropClass: backdrop,
      footerClass: "flex-row-reverse gap-2 border-t border-border bg-background mx-[-24px] mb-[-24px] mt-3 p-6",
      confirmButtonClass: "flex-1 min-w-[88px]", cancelButtonClass: "flex-1 min-w-[88px]" },
    Popover: { class: popup + " p-3" }, HoverCard: { class: popup + " p-3" },
    Tooltip: { class: popup + " px-2 py-[6px]", labelClass: caption + " text-foreground" },
    Sheet: sheet, BottomSheet: sheet,
    BottomNavigation: { itemClass: option, labelClass: caption, indicatorClass: "rounded-full bg-primary h-[3px]",
      badgeClass: circle, badgeLabelClass: caption },
    FilterBar: { class: "gap-2", resetButtonClass: rounded, resetLabelClass: body },
    Inspector: p => ({ class: p.variant || p.color ? "" : surface, titleClass: strong, actionsClass: "gap-2" }),
    Collapsible: { triggerClass: "rounded-[4px] " + subtle, indicatorClass: caption, labelClass: body },
    Separator: { lineClass: "bg-border" },
    DataTable: { classes: { header: "bg-background", headerCell: strong, rowHover: "bg-muted", rowSelected: "bg-accent" } },
    ToastStack: { itemClass: popup, titleClass: strong, descriptionClass: body, actionClass: icon, actionLabelClass: body },
    TaskCenterView: { itemClass: surface + " p-3", labelClass: body, statusClass: caption },
    ResizablePanelGroup: { handleThumbClass: "rounded-full bg-muted-foreground" },
    SplitView: { sidebarClass: "bg-background", handleThumbClass: "rounded-full bg-muted-foreground" },
    MasterDetail: { masterClass: "bg-background", detailClass: "bg-card" },
    Scaffold: { contentClass: "bg-background" },
    Draggable: { draggingClass: "shadow-lg opacity-80" },
    DropZone: { overClass: "rounded-[4px] bg-accent border-primary" },
    ActionSheet: { ...sheet, itemClass: option, cancelClass: rounded },
    PullToRefresh: { buttonClass: icon, errorClass: caption },
    CustomWindow: { class: "border-border" },
    WindowTitleBar: p => ({ class: p.backgroundColor || p.titleBarVariant ? "" : "bg-background border-b-0",
      controlClass: "w-[46px]", titleClass: caption + " font-normal", subtitleClass: caption + " text-muted-foreground" }),
  } satisfies Required<Pick<ComponentStyles, BuiltinStyleTarget>>;
}

const chevron = () => controlSymbol("M2.5 5.5L8 11L13.5 5.5", 14, token("muted-foreground"), 1.35);

export const fluentTemplates: ComponentTemplates = {
  SwitchLayout: () => ({ width: 40, height: 20, thumbWidth: 12, inset: 4, borderWidth: 1 }),
  SelectArrow: (p, fallback) => p.arrowClass ? fallback() : chevron(),
  OptionContent: item => <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
    <View accessibilityElementsHidden class="opacity-0 group-selected/option:opacity-100 bg-primary"
      style={{ position: "absolute", start: -11, width: 3, height: 16, borderRadius: 1.5 }} />
    <Text style={{ flex: 1, numberOfLines: 1 }}>{item.title}</Text>
  </View>,
  ComboboxDisclosure: p => <BaseButton testID={p.testID} accessibilityLabel={p.label}
    accessibilityState={{ expanded: p.open, disabled: p.disabled }} disabled={p.disabled} onPress={p.toggle}
    class="hover:bg-accent active:bg-muted disabled:opacity-50 rounded-[4px]"
    style={{ width: arrowSpace - 4, height: 22, marginStart: -arrowSpace, marginEnd: 4, alignItems: "center", justifyContent: "center" }}>
    {chevron()}
  </BaseButton>,
  SearchIcon: p => <View style={{ alignSelf: "flex-end", marginEnd: 10, opacity: p.disabled ? .45 : 1 }}>
    {controlSymbol("M11.5 6.5a5 5 0 1 1-10 0a5 5 0 1 1 10 0M10.3 10.3l4.2 4.2", 14, token("muted-foreground"), 1.2)}
  </View>,
};
