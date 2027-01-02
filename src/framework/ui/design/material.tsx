import { Text, token, View } from "nsh";
import { Button as BaseButton } from "nsh/base";
import type { ComponentStyles } from "./component-styles";
import { controlSymbol } from "./control-symbol";
import type { BuiltinStyleTarget } from "./style-parts";
import type { StyleContextValues, StyleRadii } from "./style-registry";
import type { ComponentTemplates } from "./templates";
import { tw } from "./tailwind";
import type { ControlSize, FieldVariant } from "./variants";

// Material 3 baseline roles mapped to editable Maomi tokens. A tonal action
// uses secondary-container, and a selected row uses primary-container.
export const materialPalette = {
  light: {
    background: "#fef7ff", foreground: "#1d1b20", card: "#f7f2fa", "card-foreground": "var(--foreground)",
    popover: "#f3edf7", "popover-foreground": "var(--foreground)", primary: "#6750a4", "primary-foreground": "#ffffff",
    secondary: "#e8def8", "secondary-foreground": "#1d192b", muted: "#e6e0e9", "muted-foreground": "#49454f",
    accent: "#eaddff", "accent-foreground": "#21005d", border: "#cac4d0", input: "#79747e", ring: "var(--primary)",
    destructive: "#b3261e", "destructive-foreground": "#ffffff",
    "chart-1": "var(--primary)", "chart-2": "#006a6a", "chart-3": "#7d5260", "chart-4": "#8b5000", "chart-5": "#325ca8",
  },
  dark: {
    background: "#141218", foreground: "#e6e0e9", card: "#1d1b20", "card-foreground": "var(--foreground)",
    popover: "#211f26", "popover-foreground": "var(--foreground)", primary: "#d0bcff", "primary-foreground": "#381e72",
    secondary: "#4a4458", "secondary-foreground": "#e8def8", muted: "#36343b", "muted-foreground": "#cac4d0",
    accent: "#4f378b", "accent-foreground": "#eaddff", border: "#49454f", input: "#938f99", ring: "var(--primary)",
    destructive: "#f2b8b5", "destructive-foreground": "#601410",
    "chart-1": "var(--primary)", "chart-2": "#80d5d4", "chart-3": "#efb8c8", "chart-4": "#ffb86c", "chart-5": "#acc7ff",
  },
};

const cardRadius = { class: 12 };
const menuRadius = { class: 4, itemClass: 0 };
const popupRadius = { popupClass: 4, itemClass: 0 };
const dialogRadius = { class: 28 };
export const materialRadii: StyleRadii = {
  Dialog: dialogRadius, Command: { ...dialogRadius, itemClass: 12 }, ActionSheet: dialogRadius,
  Menu: menuRadius, ContextMenu: menuRadius, Select: popupRadius, Combobox: popupRadius, DatePicker: { popupClass: 28 },
  Calendar: dialogRadius, Popover: cardRadius, HoverCard: cardRadius, Tooltip: { class: 4 },
  Checkbox: { indicatorClass: 2 }, Toast: { class: 4 }, ToastStack: { itemClass: 4 }, Notify: cardRadius,
  Message: cardRadius, Inspector: cardRadius, List: cardRadius, DataTable: cardRadius, Table: { ...cardRadius, rowClass: 0 },
  Accordion: cardRadius, TaskCenterView: { itemClass: 12 }, CustomWindow: { class: 16 }, WindowTitleBar: { controlClass: 0 },
};

const label = "text-[14px] leading-[20px] font-medium";
const body = "text-[16px] leading-[24px] font-normal";
const detail = "text-[14px] leading-[20px] font-normal";
const small = "text-[12px] leading-[16px] font-normal";
const headline = "text-[24px] leading-[32px] font-normal";
const title = "text-[16px] leading-[24px] font-medium";
const pill = "rounded-full";
const surface = "bg-card border-0 shadow-none";
const popup = "bg-popover border-0 shadow-md";
const backdrop = "bg-[#00000052]";
const interaction = "hover:bg-foreground/10 active:bg-foreground/10";
const selected = "selected:bg-secondary selected:text-secondary-foreground";
const option = interaction + " " + selected + " focus:bg-accent disabled:opacity-40";
const support = { labelClass: detail, errorClass: small + " text-destructive" };
const caption = { errorClass: support.errorClass, countClass: small, descriptionClass: small + " text-muted-foreground" };
const icon = pill + " " + interaction;
const searchPath = "M10.75 6.25a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0M9.6 9.6L14 14";
const arrow = (open: boolean) => controlSymbol(open ? "M3 10.5L8 5.5L13 10.5Z" : "M3 5.5L8 10.5L13 5.5Z",
  16, token(open ? "primary" : "muted-foreground"), "fill");

// M3 fields and buttons have different intrinsic heights. The small size also
// serves the Gallery title bar, where the full 56dp field would not fit.
const sizes = {
  compact:     { small: [28, 32], medium: [36, 44], large: [40, 52] },
  standard:    { small: [32, 40], medium: [40, 56], large: [48, 60] },
  comfortable: { small: [32, 40], medium: [40, 56], large: [52, 64] },
} as const;
const height = (value: number) => "h-[" + value + "px]";
type Field = { variant?: FieldVariant; size?: ControlSize; invalid?: boolean; errorMessage?: string;
  color?: string; disabled?: boolean; type?: string; open?: boolean };
const filled = (p: Field) => !p.variant || p.variant === "filled";
const inputType = (size?: ControlSize) => size === "small" ? detail : body;
const disclosureSpace = 44;
const clearSpace = 32;

export function materialComponents({ appearance, density, radius }: StyleContextValues) {
  const compact = density === "compact";
  const button = (size: ControlSize = "medium") => height(sizes[density][size][0]);
  const fieldHeight = (size: ControlSize = "medium") => height(sizes[density][size][1]);
  const corner = "rounded-[" + radius + "px]";
  const shade = appearance === "dark" ? "bg-[#2b2930]" : "bg-[#ece6f0]";
  const field = (p: Field, multiline = false, floating = false) => {
    const frame = [multiline ? "" : fieldHeight(p.size), inputType(p.size), "shadow-none", p.size === "small" ? "px-3" : "px-4"];
    if (p.type === "search" && !p.variant && !p.color && !p.invalid && !p.errorMessage) {
      return [...frame, "rounded-full border-0 bg-muted ps-[48px] focus-visible:outline-2 focus-visible:outline-primary"].join(" ");
    }
    const error = p.invalid || p.errorMessage;
    const focus = error ? "border-destructive focus-visible:border-destructive" :
      p.color ? "" : p.open ? "border-primary" : "hover:border-foreground focus:border-primary focus-visible:border-primary";
    if (p.type === "search") frame.push("ps-[48px]");
    if (filled(p)) {
      frame.push("rounded-t-[4px] rounded-b-none border-0 border-b focus:border-b-[3px] focus-visible:outline-0");
      if (!p.color) frame.push(p.disabled ? "bg-foreground/10 border-foreground" : "bg-muted border-muted-foreground");
      if (floating) frame.push(multiline ? "pt-6" : "pt-4");
      frame.push(focus);
    } else if (p.variant === "outlined") {
      frame.push("rounded-[4px] bg-transparent border focus:border-[3px] focus-visible:outline-0");
      if (!p.color) frame.push("border-input");
      frame.push(focus);
    } else if (floating) frame.push("pt-4");
    if (p.open) {
      if (filled(p)) frame.push("border-b-[3px]");
      if (p.variant === "outlined") frame.push("border-[3px]");
    }
    return frame.join(" ");
  };
  const itemHeight = height(compact ? 40 : 48);
  const menu = { class: popup + " py-2", itemClass: [itemHeight, option, "px-4 justify-center"].join(" "),
    labelClass: body, shortcutClass: detail + " text-muted-foreground" };
  const choices = { popupClass: menu.class, itemClass: menu.itemClass + " " + body + (compact ? "" : " h-[56px]"), groupClass: label,
    errorClass: support.errorClass };
  const radio = { indicatorClass: "size-5 rounded-full border-2 bg-transparent", markClass: "size-[10px] rounded-full", labelClass: detail };
  const notice = { class: "bg-foreground border-0 shadow-md px-4 py-3", titleClass: label + " text-background",
    descriptionClass: detail + " text-background", actionClass: pill,
    actionLabelClass: label + (appearance === "dark" ? " text-[#6750a4]" : " text-[#d0bcff]") };
  const sheet = { class: "bg-popover border-0 rounded-t-[28px] rounded-b-none", titleClass: headline,
    backdropClass: backdrop, grabberClass: "w-8 h-1 rounded-full bg-muted-foreground/40", footerClass: "gap-2" };
  return {
    Button: p => {
      const variant = p.variant ?? (p.appearance === "secondary" ? "filled" : p.appearance === "subtle" ? "text" : "solid");
      const tonal = variant === "filled" && (!p.color || p.color === "primary");
      const outlined = variant === "outlined" || variant === "dashed";
      const plain = variant === "text" || variant === "link";
      const disabled = p.disabled || p.loading;
      const padding = p.size === "small" || plain ? "px-3" : "px-6";
      let paint = "border-0";
      let ink = "";
      if (disabled) {
        paint = outlined ? "bg-transparent border border-foreground/10" : plain ? "border-0 bg-transparent" : "border-0 bg-foreground/12";
        ink = "text-foreground/40";
      } else if (tonal) {
        paint = "border-0 bg-secondary";
        ink = "text-secondary-foreground";
      } else if (outlined) {
        paint = "border bg-transparent" + (!p.color ? " border-input" : "");
      } else if (plain && !p.color && p.appearance !== "danger") ink = "text-primary";
      return {
        class: [button(p.size), pill, padding, "gap-2 shadow-none overflow-hidden group/action", paint,
          p.iconStart ? "ps-4" : "", p.iconEnd ? "pe-4" : "",
          disabled ? "" : "hover:opacity-100 active:opacity-100",
          !disabled && (variant === "solid" || tonal) ? "hover:shadow-sm active:shadow-none" : ""].join(" "),
        labelClass: [label, ink].join(" "),
      };
    },
    Link: { class: icon + " px-2", labelClass: label + " hover:underline" },
    Toggle: p => ({ class: [button(p.size), pill, !p.color && !p.variant
      ? "border border-input bg-transparent pressed:bg-secondary" : ""].join(" "),
      labelClass: label + (!p.color && !p.variant ? " text-foreground" : "") }),
    ToggleGroup: { class: "gap-1", itemClass: pill, labelClass: label, errorClass: support.errorClass },
    TextField: p => ({ ...caption, labelClass: p.type === "search" ? detail : "",
      class: field(p, p.multiline, !!p.label && p.type !== "search") }),
    TextArea: p => ({ ...caption, class: field(p, true, !!p.label) }),
    SearchBox: p => ({ inputClass: field({ size: p.size, type: "search", variant: p.variant, color: p.color, disabled: p.disabled }),
      labelClass: detail, clearButtonClass: icon, clearLabelClass: label }),
    Select: p => ({ ...choices, triggerClass: field(p) + " gap-2" + (p.disabled ? " opacity-[0.38]" : ""),
      labelClass: inputType(p.size), clearButtonClass: icon,
      searchClass: "bg-muted rounded-full px-4 " + detail }),
    Combobox: p => ({ ...choices, inputClass: field(p) + (p.suffix != null ? "" :
      " pe-[" + (disclosureSpace + (p.cleanable ? clearSpace : 0)) + "px]"),
      clearButtonClass: p.suffix == null ? "size-8 ms-[-76px] me-[44px] " + icon : "",
      footerClass: "border-t border-border px-4 py-2" }),
    NumberInput: p => ({ inputClass: field(p), incrementButtonClass: icon, decrementButtonClass: icon, controlsClass: "gap-1" }),
    OtpInput: p => ({ cellClass: field(p) + " text-center", groupClass: "gap-2", caretClass: "bg-primary" }),
    Checkbox: p => ({ ...support, class: "gap-3", indicatorClass: "size-[18px] border-2 " +
      (!p.variant && !p.color && !p.indeterminate ? "bg-transparent border-muted-foreground checked:bg-primary checked:border-primary" : ""),
      markClass: "text-[14px] leading-[16px] font-semibold" }),
    Radio: p => p.variant || p.color ? { labelClass: detail } : { ...radio,
      indicatorClass: radio.indicatorClass + (p.checked ? " border-primary" : " border-muted-foreground"), markClass: radio.markClass + " bg-primary" },
    RadioGroup: { itemClass: "gap-3", labelClass: detail, errorClass: support.errorClass },
    Switch: p => {
      const disabled = p.disabled || p.loading;
      const paint = disabled ? "bg-muted/12 border-foreground/12 checked:bg-foreground/12 checked:border-transparent" :
        "bg-muted border-input checked:bg-primary checked:border-primary";
      const handle = disabled ? "bg-foreground/40 checked:bg-background" : "bg-input checked:bg-primary-foreground";
      return { class: "gap-3 group/switch" + (disabled && !p.color ? " disabled:opacity-100" : ""),
        trackClass: pill + (p.color ? "" : " " + paint),
        thumbClass: pill + (p.color ? "" : " " + handle) +
          (disabled ? "" : " group-active/switch:size-7 group-active/switch:m-[-6px] checked:group-active/switch:m-[-2px]"),
        labelClass: detail + (disabled && !p.color ? " opacity-40" : ""), loadingClass: small, errorClass: support.errorClass };
    },
    Slider: p => ({
      indicatorClass: "rounded-full bg-muted " + (p.orientation === "vertical" ? "w-1" : "h-1"),
      rangeClass: pill, thumbClass: "rounded-full size-5 shadow-sm " + (p.color ? "" : "bg-primary border-0 focus-visible:bg-primary"),
      markClass: pill, valueClass: label, errorClass: support.errorClass }),
    Progress: { trackClass: "h-1 bg-muted rounded-none", indicatorClass: "h-1 rounded-none", labelClass: label },
    Calendar: { ...support, class: "bg-popover border-0 p-3", itemClass: "rounded-full " + option,
      monthClass: title, headerClass: "mb-2", bodyClass: "gap-1" },
    DatePicker: p => ({ ...support, triggerClass: field(p), triggerLabelClass: inputType(p.size),
      popupClass: popup, itemClass: pill + " " + option }),
    TimeField: p => ({ class: field(p), labelClass: detail, segmentClass: "rounded-[8px] focus:bg-accent focus:text-accent-foreground",
      separatorClass: title, errorClass: support.errorClass }),
    FormField: { labelClass: detail, messageClass: small, requiredClass: "text-destructive" },
    FileUpload: { triggerClass: pill, itemClass: "rounded-[12px] " + option, dropClass: corner + " border border-dashed border-input bg-card", errorClass: support.errorClass },
    Badge: { class: "rounded-full px-1", dotClass: pill, labelClass: "text-[11px] leading-[16px] font-medium" },
    Avatar: { class: pill, fallbackClass: title },
    AvatarGroup: { itemClass: "rounded-full border-2 border-background", overflowClass: "rounded-full bg-accent", overflowLabelClass: label + " text-accent-foreground" },
    Skeleton: { itemClass: "bg-muted rounded-[8px]" },
    EmptyState: { class: surface + " rounded-[16px] gap-2", titleClass: headline, descriptionClass: detail, actionClass: pill, actionLabelClass: label },
    Message: { class: "border-0 px-4 py-3", labelClass: detail, iconClass: title },
    Notify: { ...notice, class: popup + " p-4", titleClass: title, descriptionClass: detail, actionLabelClass: label + " text-primary" },
    Toast: notice, ToastStack: { itemClass: notice.class, titleClass: notice.titleClass, descriptionClass: notice.descriptionClass,
      actionClass: pill, actionLabelClass: notice.actionLabelClass },
    Tabs: p => p.variant && p.variant !== "segmented" ? { labelClass: label, itemClass: corner, indicatorClass: pill } : {
      class: "bg-transparent gap-0 p-0 border-b border-border rounded-none",
      itemClass: "group/tab border-0 rounded-none hover:bg-primary/10 " + itemHeight,
      labelClass: label + " group-selected/tab:text-primary",
      indicatorClass: p.orientation === "vertical" ? "bg-primary border-0 rounded-full w-[3px] left-0" :
        "bg-primary border-0 rounded-t-full h-[3px] top-auto bottom-0",
    },
    Toolbar: { class: "bg-popover border-0 rounded-[24px] p-2 gap-1", itemClass: icon, labelClass: label },
    Pagination: { itemClass: pill + " " + option, pageSizeClass: "rounded-[8px]", summaryClass: small },
    Accordion: { class: surface, triggerClass: "py-3 px-4 " + interaction, labelClass: body, panelClass: "px-4 pb-4" },
    Tree: { itemClass: option + " min-h-[40px]", labelClass: detail },
    Table: { headerClass: "bg-popover", headerLabelClass: label, rowClass: option, footerClass: "bg-card" },
    List: { contentClass: "py-2 gap-0" },
    Menu: menu, ContextMenu: menu,
    Command: { class: popup, itemClass: option + " px-4", searchClass: body, searchBarClass: "border-b border-border",
      listClass: "p-2", groupClass: label, separatorClass: "bg-border" },
    Dialog: { class: shade + " shadow-lg border-0 p-6 gap-4", titleClass: headline, descriptionClass: detail + " text-muted-foreground",
      footerClass: "mt-2 gap-2", backdropClass: backdrop, cancelButtonClass: "px-3", confirmButtonClass: "px-3" },
    Popover: { class: popup + " p-4" }, HoverCard: { class: popup + " p-4" },
    Tooltip: { class: "bg-foreground border-0 px-2 py-1", labelClass: small + " text-background" },
    Sheet: { ...sheet, class: "bg-popover border-0 rounded-[16px]" }, BottomSheet: sheet,
    BottomNavigation: { itemClass: pill, labelClass: small + " font-medium", indicatorClass: "rounded-full bg-secondary",
      badgeClass: pill, badgeLabelClass: small },
    FilterBar: { class: "gap-2", resetButtonClass: pill, resetLabelClass: label },
    Inspector: p => ({ class: p.variant || p.color ? "" : surface, titleClass: title, actionsClass: "gap-2" }),
    Collapsible: { triggerClass: corner + " " + interaction, labelClass: title, indicatorClass: detail },
    Separator: { lineClass: "bg-border" },
    DataTable: { classes: { header: "bg-popover", headerCell: label, rowHover: "bg-muted", rowSelected: "bg-secondary" } },
    TaskCenterView: { itemClass: surface + " p-4", labelClass: title, statusClass: small },
    ResizablePanelGroup: { handleThumbClass: "bg-input rounded-full" },
    SplitView: { sidebarClass: "bg-card", handleThumbClass: "rounded-full bg-input" },
    MasterDetail: { masterClass: "bg-card", detailClass: "bg-background" },
    Scaffold: { contentClass: "bg-background" },
    Draggable: { draggingClass: "opacity-90 shadow-lg" },
    DropZone: { overClass: corner + " bg-accent border-primary" },
    ActionSheet: { ...sheet, itemClass: pill + " " + option, cancelClass: pill },
    PullToRefresh: { buttonClass: pill + " bg-popover shadow-md", errorClass: support.errorClass },
    CustomWindow: { class: "border-border" },
    WindowTitleBar: p => ({ class: p.backgroundColor || p.titleBarVariant ? "" : "bg-background border-b-0",
      titleClass: title, subtitleClass: small, controlClass: "w-[44px]" }),
  } satisfies Required<Pick<ComponentStyles, BuiltinStyleTarget>>;
}

export const materialTemplates: ComponentTemplates = {
  Button: (p, content) => {
    if (p.disabled || p.loading) return content();
    const tonal = p.variant === "filled" || (!p.variant && p.appearance === "secondary");
    const solid = p.variant === "solid" || (!p.variant && !tonal && p.appearance !== "subtle");
    const layer = tonal ? "bg-secondary-foreground" : solid ? "bg-primary-foreground" : "bg-primary";
    return <>
      <View accessibilityElementsHidden class={layer + " opacity-0 group-hover/action:opacity-[0.08] group-active/action:opacity-[0.12]"}
        style={{ position: "absolute", start: 0, end: 0, top: 0, bottom: 0, pointerEvents: "none" }} />
      {content()}
    </>;
  },
  DialogAction: action => ({ variant: "text", color: action === "cancel" ? "primary" : undefined }),
  SwitchLayout: ({ checked }) => ({ width: 52, height: 32, thumbWidth: checked ? 24 : 16, inset: checked ? 4 : 8, borderWidth: 2 }),
  SelectArrow: (p, fallback) => p.arrowClass ? fallback() : arrow(!!p.open),
  SelectPopup: { cover: false, offset: 0 },
  ComboboxDisclosure: p => <BaseButton testID={p.testID} accessibilityLabel={p.label} onPress={p.toggle} disabled={p.disabled}
    accessibilityState={{ expanded: p.open, disabled: p.disabled }}
    class="rounded-full hover:bg-foreground/10 active:bg-foreground/10 disabled:opacity-40"
    style={{ width: 32, height: 32, marginStart: -disclosureSpace, marginEnd: disclosureSpace - 32,
      alignItems: "center", justifyContent: "center" }}>{arrow(p.open)}</BaseButton>,
  SearchIcon: p => <View style={{ alignSelf: "flex-start", marginStart: 16, opacity: p.disabled ? .38 : 1 }}>
    {controlSymbol(searchPath, 22, token("muted-foreground"), 1.55)}
  </View>,
  FloatingLabel: (p, state) => {
    const up = state.focused || state.populated;
    const notch = up && p.variant === "outlined";
    const inset = p.size === "small" ? 12 : 16;
    const h = sizes[state.density][p.size ?? "medium"][1];
    const ink = p.invalid || p.errorMessage ? "destructive" : state.focused ? "primary" : "muted-foreground";
    return <Text class={tw(p.labelClass)} style={{ position: "absolute", start: inset - (notch ? 4 : 0),
      top: notch ? -8 : up ? Math.max(2, (h - 40) / 2) : (h - 24) / 2,
      maxWidth: "86%", numberOfLines: 1, paddingHorizontal: notch ? 4 : 0,
      backgroundColor: notch ? token("background") : "transparent",
      fontSize: up ? 12 : p.size === "small" ? 14 : 16, lineHeight: up ? 16 : 24,
      color: token(ink), opacity: p.disabled ? .38 : 1 }}>{p.label}</Text>;
  },
};
