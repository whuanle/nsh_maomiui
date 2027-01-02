import { Image, Text, token, View } from "nsh";
import { Button as BaseButton } from "nsh/base";
import type { ControlSize } from "./variants";
import type { ComponentTemplates } from "./templates";
import type { ComponentStyles } from "./component-styles";
import type { BuiltinStyleTarget } from "./style-parts";
import type { StyleContextValues, StyleRadii } from "./style-registry";

export const macOSPalette = {
  light: {
    background: "#f5f5f7", foreground: "#1d1d1f", card: "#ffffff", "card-foreground": "var(--foreground)",
    popover: "#fdfdfd", "popover-foreground": "var(--foreground)", secondary: "#ededed", "secondary-foreground": "var(--foreground)",
    primary: "#0071e3", "primary-foreground": "#ffffff", ring: "#007aff",
    muted: "#efeff2", "muted-foreground": "#63636b", accent: "#e1eeff", "accent-foreground": "#003e86",
    border: "#d8d8de", input: "#dddddd", destructive: "#cc3028", "destructive-foreground": "#ffffff",
    "chart-1": "#0066cc", "chart-2": "#248a3d", "chart-3": "#8944ab", "chart-4": "#b85c00", "chart-5": "#cd284d",
  },
  dark: {
    background: "#1c1c1e", foreground: "#f5f5f7", card: "#2c2c2e", "card-foreground": "var(--foreground)",
    popover: "#323234", "popover-foreground": "var(--foreground)", secondary: "#353536", "secondary-foreground": "var(--foreground)",
    primary: "#0972e3", "primary-foreground": "#ffffff", ring: "#70b7ff",
    muted: "#353538", "muted-foreground": "#b6b6bd", accent: "#1e456c", "accent-foreground": "#e4f2ff",
    border: "#48484b", input: "#414143", destructive: "#ff746c", "destructive-foreground": "#250604",
    "chart-1": "#72baff", "chart-2": "#30d158", "chart-3": "#d68af5", "chart-4": "#ff9f0a", "chart-5": "#ff6685",
  },
};

type FieldState = { variant?: string; color?: string; invalid?: boolean; errorMessage?: string; disabled?: boolean };
const plain = (p: FieldState) => !p.variant && !p.color && !p.invalid && !p.errorMessage;
const corners = (r: number) => "rounded-[" + r + "px]";
const body = "text-[13px] leading-[18px]";
const label = body + " font-medium";
const caption = "text-[12px] leading-[16px]";
const title = "text-[15px] leading-[20px] font-semibold";
const knob = "rounded-full bg-[#ffffff] shadow-sm";
const thin = "border border-border";
const menuRadius = { class: 11, itemClass: 5 };
const fieldPopup = { popupClass: 11, itemClass: 5 };
const modal = { class: 16 };
export const macOSRadii: StyleRadii = {
  Dialog: modal, Sheet: modal, BottomSheet: modal, ActionSheet: modal, Command: { ...modal, itemClass: 5 },
  Menu: menuRadius, ContextMenu: menuRadius, Select: fieldPopup, Combobox: fieldPopup, DatePicker: { popupClass: 11 },
  Popover: { class: 11 }, HoverCard: { class: 11 }, Tooltip: { class: 6 }, Toast: { class: 11 }, Notify: { class: 11 },
  ToastStack: { itemClass: 11 }, Checkbox: { indicatorClass: 4 }, Message: { class: 10 },
  List: { class: 10 }, Table: { class: 10, rowClass: 5 }, DataTable: { class: 10 }, Tree: { itemClass: 6 },
  Calendar: { class: 13 }, Inspector: { class: 13 }, TaskCenterView: { itemClass: 13 }, Accordion: { itemClass: 10 },
  CustomWindow: { class: 12 }, WindowTitleBar: { controlClass: 6 },
};
const popup = "bg-popover border border-border shadow-lg";
const option = "hover:bg-accent focus:bg-accent selected:bg-accent disabled:opacity-50";

// AppKit controls use independent intrinsic heights. The knob has a 2pt inset at both stops.
const spacing = { compact: -2, standard: 0, comfortable: 6 };
const sizes = {
  small:  { button: 20, input: 22, padding: 10, track: 44, thumb: 26 },
  medium: { button: 24, input: 24, padding: 12, track: 54, thumb: 32 },
  large:  { button: 28, input: 24, padding: 14, track: 64, thumb: 38 },
};
const textSize = (size?: ControlSize) => size === "small" ? "text-[11px] leading-[15px]" : body;
const px = (key: string, value: number) => key + "-[" + value + "px]";
// The combo host lays out input, clear and suffix in one row. Inset both actions
// without changing the text field's width as the clear button appears.
const disclosureWidth = 23;
const disclosureInset = 5;
const disclosureSpace = disclosureWidth + disclosureInset;
const clearSpace = disclosureSpace + 2 + 20;
const focus = "focus:border-ring focus:outline-2 focus:outline-ring/40 focus-visible:outline-ring/40";
const menuItem = "rounded-[5px] px-2 hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground disabled:opacity-50";

const menu = { class: popup + " p-[5px]", itemClass: "hover:bg-accent focus:bg-accent",
  labelClass: body, shortcutClass: caption + " text-muted-foreground" };
const notice = { class: popup, titleClass: label, descriptionClass: caption, actionClass: "rounded-[6px]", actionLabelClass: label };
const pane = "border border-border bg-card";
const sheet = { class: "bg-popover border border-border shadow-lg", titleClass: title,
  grabberClass: "bg-input rounded-full", backdropClass: "bg-[#0000003d]", footerClass: "gap-[8px]" };
const radio = { indicatorClass: "rounded-full shadow-sm", markClass: "rounded-full", labelClass: body };

export function macOSComponents({ density, radius, appearance }: StyleContextValues) {
  const delta = spacing[density];
  const height = (size: ControlSize = "medium", kind: "button" | "input" = "button") => px("h", sizes[size][kind] + delta);
  const control = corners(radius);
  const bezel = (size: ControlSize = "medium") => size === "large" ? "rounded-full"
    : size === "small" ? corners(Math.max(0, radius - 2)) : control;
  const dim = appearance === "dark";
  const field = (p: FieldState) => p.variant === "underlined" ? "" :
    control + (plain(p) ? " " + (dim ? "bg-background" : "bg-card") + " border-input shadow-none " + focus : "");
  const editor = (p: FieldState & { size?: ControlSize; multiline?: boolean; type?: string }, multiline = p.multiline) => [
    multiline ? "" : height(p.size, "input"), textSize(p.size), "px-[6px]",
    p.type === "search" ? "ps-[24px]" : "", field(p),
  ].join(" ");
  const text = { labelClass: label, descriptionClass: caption, countClass: caption, errorClass: caption };
  const neutral = (disabled?: boolean) => disabled ? "border-0 bg-secondary opacity-50" :
    "bg-secondary border-0 shadow-none hover:opacity-90 active:opacity-70";
  const items = px("h", 24 + delta) + " " + menuItem + " " + body;
  const icon = control + " hover:bg-secondary active:bg-accent";
  const segment = "rounded-[6px]";
  return {
    Button: p => {
      const size = p.size ?? "medium";
      const secondary = !p.color && !p.variant && p.appearance === "secondary";
      const solid = p.variant === "solid" || (!p.variant && p.appearance !== "subtle" && !secondary);
      const primary = (!p.color || p.color === "primary") && (!p.appearance || p.appearance === "primary");
      let surface = solid ? "border-0 active:opacity-75" : "";
      let ink = "";
      if (p.loading) surface = "border-0";
      else if (secondary) surface = neutral(p.disabled);
      else if (p.disabled) {
        surface = primary && solid ? "border-0 bg-primary opacity-70" : "border-0";
        ink = primary && solid ? "text-primary-foreground opacity-60" : "opacity-60";
      }
      return {
        class: [height(size), bezel(size), px("px", sizes[size].padding), "gap-[5px] shadow-none", surface].join(" "),
        labelClass: [textSize(size), "font-normal", ink].join(" "),
      };
    },
    Link: { class: "rounded-[4px]", labelClass: body + " hover:underline" },
    Toggle: p => ({ class: height(p.size) + " " + segment + (!p.variant && !p.color ? " pressed:shadow-sm" : ""), labelClass: label }),
    ToggleGroup: { class: "gap-[2px]", itemClass: segment, labelClass: label },
    TextField: p => ({ ...text, class: editor(p) }),
    TextArea: p => ({ ...text, class: editor(p, true) }),
    SearchBox: p => ({ inputClass: field(p), labelClass: label, clearButtonClass: icon, clearLabelClass: caption }),
    Select: p => ({
      triggerClass: [height(p.size), p.variant === "underlined" ? "" : bezel(p.size),
        px("px", sizes[p.size ?? "medium"].padding), plain(p) ? neutral(p.disabled) : ""].join(" "),
      labelClass: textSize(p.size) + " font-normal", popupClass: popup + " p-[5px]",
      itemClass: items, searchClass: control + " bg-muted", clearButtonClass: "size-5",
    }),
    Combobox: p => ({
      inputClass: editor(p) + (p.suffix != null ? "" : " " + px("pe", (p.cleanable ? clearSpace : disclosureSpace) + 4)),
      clearButtonClass: p.suffix == null ? ["size-5", px("ms", -clearSpace), px("me", clearSpace - 20)].join(" ") : "",
      popupClass: popup + " p-[5px]", itemClass: items, footerClass: "border-t border-border",
    }),
    NumberInput: p => ({ inputClass: editor(p), incrementButtonClass: icon,
      decrementButtonClass: icon, controlsClass: "gap-[2px]" }),
    OtpInput: p => ({ cellClass: field(p) + " font-medium", groupClass: "gap-[5px]", caretClass: "rounded-full" }),
    Checkbox: { indicatorClass: "shadow-sm", markClass: "font-semibold", labelClass: body },
    Radio: radio, RadioGroup: { ...radio, itemClass: "rounded-[5px]" },
    Switch: p => {
      const faded = p.disabled && !p.loading && !p.color;
      const track = faded ? "bg-secondary/60 checked:bg-primary/70" : "bg-secondary checked:bg-primary";
      return { class: faded ? "disabled:opacity-100" : "", trackClass: "rounded-full " + (p.color ? "" : track),
        thumbClass: knob, labelClass: body + (faded ? " opacity-50" : "") };
    },
    Slider: p => ({ indicatorClass: "rounded-full bg-input " + (p.orientation === "vertical" ? "w-[4px]" : "h-[4px]"),
      rangeClass: "rounded-full", thumbClass: knob + " border border-[#0000001a]", markClass: "rounded-full", valueClass: caption }),
    Progress: { trackClass: "rounded-full bg-secondary", indicatorClass: "rounded-full", labelClass: caption },
    Calendar: { class: pane, itemClass: "rounded-full", labelClass: body, headerClass: "gap-[6px]", bodyClass: "gap-[2px]" },
    DatePicker: p => ({ triggerClass: field(p), triggerLabelClass: body, popupClass: popup, itemClass: "rounded-full", labelClass: body }),
    TimeField: p => ({ class: field(p), segmentClass: "rounded-[4px] focus:bg-accent", separatorClass: body }),
    FormField: { labelClass: label, messageClass: caption, requiredClass: "text-destructive" },
    FileUpload: { triggerClass: control, itemClass: "rounded-[7px]", dropClass: "rounded-[12px] bg-muted", errorClass: caption },
    Badge: { class: "rounded-full", labelClass: "text-[11px] font-semibold", dotClass: "rounded-full" },
    Avatar: { class: "rounded-full", fallbackClass: "font-semibold" },
    AvatarGroup: { itemClass: "rounded-full border-card", overflowClass: "rounded-full bg-secondary", overflowLabelClass: caption },
    Skeleton: { itemClass: "rounded-[6px]" },
    EmptyState: { class: "rounded-[14px]", titleClass: title, descriptionClass: body, actionClass: control, actionLabelClass: label },
    Message: { class: "shadow-sm", labelClass: body, iconClass: label },
    Notify: notice, Toast: notice,
    Tabs: p => p.variant && p.variant !== "segmented" ? { labelClass: label } : {
      class: "rounded-[9px] bg-secondary min-h-[28px]", itemClass: "rounded-[6px] min-h-[22px]",
      indicatorClass: "bg-card rounded-[6px] shadow-sm border-0", labelClass: label },
    Toolbar: { class: "bg-muted rounded-[9px]", itemClass: icon, labelClass: label },
    Pagination: { itemClass: segment, summaryClass: caption, pageSizeClass: control },
    Accordion: { triggerClass: "hover:bg-muted", labelClass: label, panelClass: "bg-card" },
    Tree: { itemClass: "selected:bg-accent hover:bg-muted", labelClass: body },
    Table: { headerClass: "bg-muted", headerLabelClass: caption + " font-semibold",
      rowClass: "hover:bg-accent", labelClass: body, footerClass: "bg-muted" },
    List: { contentClass: "gap-[2px]" },
    Menu: menu, ContextMenu: menu,
    Command: { class: "bg-popover shadow-lg " + thin, itemClass: option, searchClass: "text-[17px]",
      searchBarClass: "border-b border-border", listClass: "p-[5px]" },
    Dialog: { class: "bg-popover shadow-lg " + thin, titleClass: title, descriptionClass: body,
      backdropClass: "bg-[#0000003d]", footerClass: "gap-[8px]", cancelButtonClass: "min-w-[76px]", confirmButtonClass: "min-w-[76px]" },
    Popover: { class: popup }, HoverCard: { class: popup },
    Tooltip: { class: "bg-popover border border-border shadow-md", labelClass: caption + " text-foreground" },
    Sheet: sheet, BottomSheet: sheet,
    BottomNavigation: { itemClass: "rounded-[9px]", labelClass: caption, indicatorClass: "rounded-full", badgeClass: "rounded-full" },
    FilterBar: { resetButtonClass: control, resetLabelClass: label },
    Inspector: p => ({ class: p.variant || p.color ? "" : pane, titleClass: title, actionsClass: "gap-2" }),
    Collapsible: { triggerClass: "rounded-[6px]", indicatorClass: caption, labelClass: label },
    Separator: { lineClass: "rounded-full" },
    DataTable: { classes: { header: "bg-muted", headerCell: "font-semibold", rowHover: "bg-accent" } },
    ToastStack: { itemClass: popup, titleClass: label, descriptionClass: caption, actionLabelClass: label },
    TaskCenterView: { itemClass: pane, labelClass: label, statusClass: caption },
    ResizablePanelGroup: { handleThumbClass: "rounded-full" },
    SplitView: { sidebarClass: "bg-muted", handleThumbClass: "rounded-full" },
    MasterDetail: { masterClass: "bg-muted", detailClass: "bg-background" },
    Scaffold: { contentClass: "bg-background" },
    Draggable: { draggingClass: "opacity-80 shadow-sm" },
    DropZone: { overClass: "bg-accent rounded-[9px] border-ring" },
    ActionSheet: { ...sheet, itemClass: "rounded-[9px]", cancelClass: "rounded-[9px]" },
    PullToRefresh: { buttonClass: control, errorClass: caption },
    CustomWindow: { class: "border-border" },
    WindowTitleBar: p => ({ class: p.titleBarVariant || p.backgroundColor ? "" : dim ? "bg-card border-border" : "bg-muted border-border",
      titleClass: "text-[14px] font-semibold", subtitleClass: "text-[11px]", controlClass: "w-[22px]" }),
  } satisfies Required<Pick<ComponentStyles, BuiltinStyleTarget>>;
}

// Render the disclosure and search marks as vectors at the host scale.
function symbol(path: string, size: number, ink: string) {
  const xml = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16">' +
    '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="' + path + '"/></svg>';
  return <Image accessibilityElementsHidden src={"data:image/svg+xml," + encodeURIComponent(xml)}
    fadeDuration={0} style={{ width: size, height: size, tintColor: ink, pointerEvents: "none" }} />;
}

export const macOSTemplates: ComponentTemplates = {
  SwitchLayout: ({ size = "medium" }, density) => {
    const { track, button, thumb } = sizes[size];
    const offset = spacing[density];
    return { width: track + offset * 2, height: button + offset, thumbWidth: thumb + offset, inset: 2 };
  },
  SelectArrow: (p, fallback) => p.arrowClass ? fallback() : symbol("M4 6L8 2L12 6M4 10L8 14L12 10",
    p.size === "small" ? 10 : p.size === "large" ? 15 : 12, token("foreground")),
  ComboboxDisclosure: p => <BaseButton testID={p.testID} disabled={p.disabled} onPress={p.toggle}
    accessibilityLabel={p.label} accessibilityState={{ expanded: p.open, disabled: p.disabled }}
    class="active:opacity-60 disabled:opacity-50" style={{ width: disclosureWidth, height: 17, marginStart: -disclosureSpace, marginEnd: disclosureInset,
      borderRadius: 5, alignItems: "center", justifyContent: "center", backgroundColor: token("secondary") }}>
    {symbol("M4 6L8 10L12 6", 12, token("foreground"))}
  </BaseButton>,
  SearchIcon: p => <View style={{ paddingLeft: 7, opacity: p.disabled ? .45 : .8 }}>
    {symbol("M11.5 6.5a5 5 0 1 1-10 0a5 5 0 1 1 10 0M10.3 10.3l4.2 4.2", 14, token("muted-foreground"))}
  </View>,

  WindowControls: ({ button }) => {
    const light = (fill: string, symbol: string) => (hovered: () => boolean) => (
      <View style={{ height: 13, width: 13, borderRadius: 6.5, borderWidth: 0.5, borderColor: "#00000029",
        backgroundColor: fill, alignItems: "center", justifyContent: "center" }}>
        <If when={hovered()}>
          <Text accessibilityElementsHidden style={{ fontSize: 12, lineHeight: 12, color: "#0000009e", fontWeight: "600" }}>{symbol}</Text>
        </If>
      </View>
    );
    return <View style={{ flexDirection: "row", alignSelf: "stretch", paddingHorizontal: 9 }}>
      {button("close", light("#ff5f57", "×"))}
      {button("minimize", light("#ffbd2e", "−"))}
      {button("maximize", light("#28c840", "+"))}
    </View>;
  },
};
