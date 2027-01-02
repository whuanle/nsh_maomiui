import { useComponentStyles } from "../design/component-styles";
import { useTemplate } from "../design/templates";
import { tw, focusBorder, hasVariant, type TailwindProps } from "../design/tailwind";
import { dataTableStyles, useTheme, typography } from "../design/theme";
import { componentPalette, type ComponentColor, type ControlSize } from "../design/variants";
import { Button, Select } from "../controls/controls";
import { motionTokens } from "../design/motion";
import { availableWidth } from "../layout/layout";
import { useI18n } from "../design/i18n";
import { gridCellID } from "../grid-semantics";
import type { JSX, ViewStyle } from "nsh";
import { List as BaseList, cleanup, computed, signal, Text, token, View } from "nsh";
import {
  Accordion as BaseAccordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  Button as BaseButton,
  ContextMenu as BaseContextMenu,
  DataTable as BaseDataTable,
  Dialog as BaseDialog,
  Menu as BaseMenu,
  MenuItem,
  Pagination as BasePagination,
  Popover as BasePopover,
  Sheet as BaseSheet,
  Tab,
  Tabs as BaseTabs,
  Table as BaseTable,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Toast as BaseToast,
  ToastManager,
  ToastStack as BaseToastStack,
  Toolbar as BaseToolbar,
  ToolbarGroup,
  ToolbarSeparator,
  Tooltip as BaseTooltip,
  Tree as BaseTree,
  type DataTableColumn,
  type DataTableCell,
  type DataTableHeaderCell,
  type DataTableProps as BaseDataTableProps,
  type DataTableRef,
  type DataTableSelection,
  type OpenChangeReason,
  type SheetDetent,
  type ToastEntry,
  type ToastTransitionStatus,
  type TreeItem,
} from "nsh/base";

interface MessageAppearance {
  color?: ComponentColor;
  variant?: "solid" | "outlined" | "filled";
}

function useMessageColors(props: MessageAppearance, fallback: () => ComponentColor) {
  const theme = useTheme();
  return computed(() => {
    const palette = componentPalette(props.color ?? fallback(), theme.appearance === "highContrast");
    switch (props.variant) {
      case "outlined": return { background: token("card"), text: palette.ink, border: palette.ink };
      case "filled": return { background: palette.fill, text: palette.softInk, border: palette.ink };
      default: return { background: palette.ink, text: palette.onSolid, border: palette.ink };
    }
  });
}

export interface TooltipProps extends TailwindProps, MessageAppearance {
  maxWidth?: number;
  labelClass?: string;
  label: string;
  children?: JSX.Element;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: string) => void;
  placement?: "top" | "bottom" | "left" | "right";
  delay?: number;
  disabled?: boolean;
  testID?: string;
}

export function Tooltip(source: TooltipProps) {
  const props = useComponentStyles("Tooltip", source, "labelClass");
  const colors = useMessageColors(props, () => "default");
  const custom = () => props.color || props.variant;
  const bubble = () => (
    <BaseTooltip
      class={tw(props)}
      open={props.open}
      defaultOpen={props.defaultOpen}
      placement={props.placement ?? "top"}
      delay={props.delay}
      disabled={props.disabled}
      onOpenChange={({ open, reason }) => props.onOpenChange?.(open, reason)}
      style={{
        maxWidth: props.maxWidth ?? 260,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: custom() ? colors().border : token("border"),
        backgroundColor: custom() ? colors().background : token("foreground"),
      }}
    >
      <Text class={tw(props.labelClass)} style={{ ...typography.body, color: custom() ? colors().text : token("background") }}>{props.label}</Text>
    </BaseTooltip>
  );
  // NSH evaluates children on each read. Only the wrapper should instantiate them.
  if (!("children" in props)) return bubble();
  return <View testID={props.testID} tooltip={bubble()}>{props.children}</View>;
}

export interface TabOption<T extends string = string> {
  key: T;
  label: string;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> extends TailwindProps {
  variant?: "segmented" | "line" | "solid" | "filled";
  color?: ComponentColor;
  size?: ControlSize;
  block?: boolean;
  itemClass?: string;
  labelClass?: string;
  indicatorClass?: string;
  value: T;
  onValueChange: (value: T) => void;
  options: readonly TabOption<T>[];
  orientation?: "horizontal" | "vertical";
  disabledKeys?: readonly T[];
  accessibilityLabel?: string;
  testID?: string;
  renderPanel?: (value: T) => JSX.Element;
}

export function Tabs<T extends string>(source: TabsProps<T>) {
  const props = useComponentStyles("Tabs", source, "itemClass", "labelClass", "indicatorClass");
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  const segmented = () => !props.variant || props.variant === "segmented";
  const selectedText = () => props.variant === "solid" ? palette().onSolid
    : props.variant === "filled" ? palette().softInk : props.color || !segmented() ? palette().ink : token("foreground");
  const indicator = (): ViewStyle => {
    const vertical = props.orientation === "vertical";
    if (props.variant === "line") {
      return { ...(vertical ? { left: 0, width: 3 } : { bottom: 0, height: 3 }), backgroundColor: palette().ink };
    }
    return {
      ...(vertical ? { left: 3, right: 3 } : { top: 3, bottom: 3 }),
      borderRadius: token("radius"), borderWidth: segmented() ? 1 : 0,
      borderColor: props.color ? palette().ink : token("border"),
      backgroundColor: props.variant === "solid" ? palette().ink : props.variant === "filled" ? palette().fill : token("card"),
    };
  };
  const hasSelection = () => props.options.some(option => option.key === props.value);
  return (
    <View style={{ gap: 8 }}>
      <BaseTabs
        class={tw(props)}
        orientation={props.orientation ?? "horizontal"}
        accessibilityLabel={props.accessibilityLabel}
        testID={props.testID}
        indicatorClass={tw(props.indicatorClass)} indicatorStyle={indicator()}
        style={{
          minHeight: theme.metrics.row[props.size ?? "medium"],
          flexDirection: props.orientation === "vertical" ? "column" : "row",
          flexWrap: props.orientation === "vertical" ? "nowrap" : "wrap",
          gap: 2,
          padding: 3,
          borderRadius: token("radius") as number,
          backgroundColor: segmented() ? token("muted") : "transparent",
          alignSelf: props.orientation === "vertical" ? "flex-start" : "stretch",
        }}
      >
        {props.options.map((option) => {
          // State reads belong to each tab. Replacing the whole list on selection loses focus.
          const selected = () => option.key === props.value;
          const disabled = () => option.disabled || props.disabledKeys?.includes(option.key) || false;
          return (
            <Tab
              class={tw(props.itemClass, focusBorder + " active:opacity-72! disabled:opacity-50!")}
              selected={selected()}
              disabled={disabled()}
              onPress={() => {
                if (!disabled()) props.onValueChange(option.key);
              }}
              accessibilityLabel={option.label}
              style={{
                minHeight: theme.metrics.row[props.size ?? "medium"] - 6,
                flex: props.block && props.orientation !== "vertical" ? 1 : undefined,
                minWidth: props.orientation === "vertical" ? 120 : props.block ? 0 : 100,
                paddingHorizontal: 10,
                borderRadius: token("radius") as number,
                borderWidth: 1,
                borderColor: "transparent",
                alignItems: "center",
                justifyContent: "center",
              }}
              hoverStyle={disabled() || selected() || hasVariant(props.itemClass, "hover") ? undefined : { backgroundColor: token("accent") }}
            >
              <Text
                class={tw(props.labelClass)}
                style={{
                  fontSize: 13,
                  fontWeight: selected() ? "600" : "500",
                  color: selected() ? selectedText() : token("muted-foreground"),
                }}
              >
                {option.label}
              </Text>
            </Tab>
          );
        })}
      </BaseTabs>
      {hasSelection() && props.renderPanel ? props.renderPanel(props.value) : null}
    </View>
  );
}

export type OverlayCloseReason = OpenChangeReason;
export type DialogCloseReason = "confirm" | "cancelPress" | "cancel" | "backdropPress" | "swipe";

export interface PopoverProps extends TailwindProps {
  closeOnEscape?: boolean;
  closeOnPressOutside?: boolean;
  margin?: number;
  size?: ControlSize;
  triggerClass?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: OverlayCloseReason) => void;
  trigger: JSX.Element;
  children?: JSX.Element;
  placement?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  offset?: number;
  disabled?: boolean;
  testID?: string;
}

export function Popover(source: PopoverProps) {
  const props = useComponentStyles("Popover", source, "triggerClass");
  const draft = signal(props.defaultOpen ?? false);
  const open = () => !props.disabled && (props.open ?? draft());
  return (
    <BasePopover
      popupClass={tw(props)}
      class={tw(props.triggerClass)}
      open={open()}
      defaultOpen={props.defaultOpen}
      placement={props.placement}
      align={props.align}
      offset={props.offset}
      margin={props.margin}
      closeOnEscape={props.closeOnEscape}
      closeOnPressOutside={props.closeOnPressOutside}
      trigger={props.trigger}
      testID={props.testID}
      popupStyle={{
        minWidth: Math.min(props.size === "small" ? 160 : props.size === "large" ? 320 : 220, availableWidth(props.margin ?? 8)),
        maxWidth: availableWidth(props.margin ?? 8),
        padding: 12,
        borderRadius: token("radius") as number,
        borderWidth: 1,
        borderColor: token("border"),
        backgroundColor: token("popover"),
      }}
      onOpenChange={({ open: next, reason }) => {
        if (props.disabled) return;
        if (props.open === undefined) draft.set(next);
        props.onOpenChange?.(next, reason);
      }}
    >
      {props.children}
    </BasePopover>
  );
}

export interface MenuItemOption {
  shortcut?: string;
  id: string;
  testID?: string;
  label: string;
  disabled?: boolean;
  destructive?: boolean;
  checked?: boolean;
}

export interface MenuProps extends TailwindProps {
  color?: ComponentColor;
  size?: ControlSize;
  shortcutClass?: string;
  triggerClass?: string;
  itemClass?: string;
  labelClass?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: OverlayCloseReason) => void;
  onSelect?: (id: string) => void;
  items: readonly MenuItemOption[];
  trigger: JSX.Element;
  placement?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  disabled?: boolean;
  testID?: string;
}

function MenuItems(props: ContextMenuProps) {
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  return props.items.map((item) => (
    <MenuItem
      class={tw(props.itemClass)}
      testID={item.testID}
      disabled={props.disabled || item.disabled}
      destructive={item.destructive}
      checked={item.checked}
      onSelect={() => props.onSelect?.(item.id)}
      style={{ minHeight: availableWidth() < 600 ? 44 : props.size ? theme.metrics.control[props.size] : 32,
        paddingHorizontal: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12,
        backgroundColor: item.checked ? props.color ? palette().fill : token("accent") : "transparent", borderRadius: 4 }}
    >
      <Text class={tw(props.labelClass)} style={{ fontSize: 13, flexShrink: 1, color: item.destructive ? token("destructive")
        : item.checked && props.color ? palette().softInk : token("foreground") }}>{item.label}</Text>
      {item.shortcut ? <Text class={tw(props.shortcutClass)} style={{ ...typography.caption, color: token("muted-foreground") }}>{item.shortcut}</Text> : null}
    </MenuItem>
  ));
}

export type ContextMenuProps = Omit<MenuProps, "placement" | "align">;

export function ContextMenu(source: ContextMenuProps) {
  const props = useComponentStyles("ContextMenu", source, "labelClass", "shortcutClass", "triggerClass", "itemClass");
  const draft = signal(props.defaultOpen ?? false);
  return (
    <BaseContextMenu
      popupClass={tw(props)}
      class={tw(props.triggerClass)}
      open={!props.disabled && (props.open ?? draft())}
      trigger={props.trigger}
      disabled={props.disabled}
      testID={props.testID}
      popupStyle={menuStyle()}
      onOpenChange={({ open, reason }) => {
        if (props.open === undefined) draft.set(open);
        props.onOpenChange?.(open, reason);
      }}
    >
      {MenuItems(props)}
    </BaseContextMenu>
  );
}

function menuStyle() {
  return {
    minWidth: Math.min(180, availableWidth(8)),
    maxWidth: availableWidth(8),
    padding: 4,
    borderRadius: token("radius"),
    borderWidth: 1,
    borderColor: token("border"),
    backgroundColor: token("popover"),
  };
}

export function Menu(source: MenuProps) {
  const props = useComponentStyles("Menu", source, "shortcutClass", "triggerClass", "itemClass", "labelClass");
  const draft = signal(props.defaultOpen ?? false);
  const open = () => !props.disabled && (props.open ?? draft());
  return (
    <BaseMenu
      popupClass={tw(props)}
      class={tw(props.triggerClass)}
      open={open()}
      defaultOpen={props.defaultOpen}
      placement={props.placement}
      align={props.align}
      trigger={props.trigger}
      testID={props.testID}
      popupStyle={menuStyle()}
      onOpenChange={({ open: next, reason }) => {
        if (props.disabled) return;
        if (props.open === undefined) draft.set(next);
        props.onOpenChange?.(next, reason);
      }}
    >
      {MenuItems(props)}
    </BaseMenu>
  );
}

export interface DialogProps extends TailwindProps {
  size?: ControlSize;
  confirmDisabled?: boolean;
  confirmColor?: ComponentColor;
  animation?: "slide" | "fade" | "none";
  backdropClass?: string;
  titleClass?: string;
  descriptionClass?: string;
  footerClass?: string;
  confirmButtonClass?: string;
  cancelButtonClass?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: DialogCloseReason) => void;
  onConfirm?: () => void;
  confirmLabel?: string;
  destructive?: boolean;
  cancelLabel?: string;
  onCancel?: () => void;
  title?: string;
  description?: string;
  children?: JSX.Element;
  role?: "dialog" | "alertdialog";
  testID?: string;
}

export function Dialog(source: DialogProps) {
  const template = useTemplate("Dialog");
  const action = useTemplate("DialogAction");
  const cancel = computed(() => action()?.("cancel"));
  const confirm = computed(() => action()?.("confirm"));
  const props = useComponentStyles("Dialog", source,
    "backdropClass", "titleClass", "descriptionClass", "footerClass", "confirmButtonClass", "cancelButtonClass");
  const theme = useTheme();
  const draft = signal(props.defaultOpen ?? false);
  const open = () => props.open ?? draft();
  const i18n = useI18n();
  const close = (reason: DialogCloseReason) => {
    if (!open() || (reason === "confirm" && props.confirmDisabled)) return;
    if (props.open === undefined) draft.set(false);
    if (reason === "confirm") props.onConfirm?.();
    else props.onCancel?.();
    props.onOpenChange?.(false, reason);
  };
  const content = () => (
    <>
      {props.title ? <Text class={tw(props.titleClass)} style={{ fontSize: 16, lineHeight: 22, fontWeight: "600", color: token("foreground") }}>{props.title}</Text> : null}
      {props.description ? <Text class={tw(props.descriptionClass)} style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{props.description}</Text> : null}
      {props.children}
    </>
  );
  return (
    <BaseDialog
      class={tw(props)}
      open={open()}
      role={props.role ?? "dialog"}
      animation={theme.motion === "reduced" ? "none" : (props.animation ?? theme.transitions.dialog)}
      testID={props.testID}
      accessibilityLabel={props.title}
      accessibilityDescription={props.description}
      backdropClass={tw(props.backdropClass)} backdropStyle={{ backgroundColor: "rgba(0,0,0,0.35)" }}
      style={{
        margin: "auto",
        width: props.size === "small" ? 300 : props.size === "large" ? 560 : 380,
        maxWidth: "90%",
        padding: theme.metrics.panel,
        gap: 12,
        borderRadius: token("radius") as number,
        borderWidth: 1,
        borderColor: token("border"),
        backgroundColor: token("popover"),
      }}
      onOpenChange={({ reason }) => close(reason)}
    >
      {template() ? template()!(props, content) : content()}
      <If when={!!props.onConfirm}>
        <View class={tw(props.footerClass)} style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 }}>
          <Button class={props.cancelButtonClass} appearance="secondary" variant={cancel()?.variant} color={cancel()?.color}
            label={props.cancelLabel ?? i18n.t("common.cancel")} onPress={() => close("cancelPress")} />
          <Button class={props.confirmButtonClass} appearance={props.destructive ? "danger" : "primary"}
            variant={confirm()?.variant} color={props.confirmColor ?? (props.destructive ? undefined : confirm()?.color)} disabled={props.confirmDisabled}
            label={props.confirmLabel ?? i18n.t("common.confirm")} onPress={() => close("confirm")} />
        </View>
      </If>
    </BaseDialog>
  );
}

export interface SheetProps extends TailwindProps {
  size?: ControlSize;
  titleClass?: string;
  backdropClass?: string;
  footerClass?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: OverlayCloseReason) => void;
  onCancel?: () => void;
  side?: "top" | "bottom" | "left" | "right";
  title?: string;
  children?: JSX.Element;
  footer?: JSX.Element;
  detents?: readonly SheetDetent[];
  detent?: SheetDetent | null;
  onDetentChange?: (detent: SheetDetent) => void;
  grabber?: boolean;
  grabberClass?: string;
  grabberAccessibilityLabel?: string;
  closeOnSwipe?: boolean;
  closeOnEscape?: boolean;
  closeOnBackdropPress?: boolean;
  testID?: string;
}

export function Sheet(source: SheetProps) {
  const props = useComponentStyles("Sheet", source, "titleClass", "backdropClass", "footerClass", "grabberClass");
  const draft = signal(props.defaultOpen ?? false);
  const draftDetent = signal<SheetDetent | null>(props.detents?.[0] ?? null);
  const open = () => props.open ?? draft();
  const detent = () => props.detent ?? draftDetent();
  return (
    <BaseSheet
      footerClass={tw(props.footerClass)}
      backdropClass={tw(props.backdropClass)}
      popupClass={tw(props)}
      open={open()}
      defaultOpen={props.defaultOpen}
      side={props.side ?? "bottom"}
      accessibilityLabel={props.title}
      grabber={props.grabber}
      grabberClass={tw(props.grabberClass)}
      grabberAccessibilityLabel={props.grabberAccessibilityLabel}
      closeOnSwipe={props.closeOnSwipe}
      closeOnEscape={props.closeOnEscape}
      closeOnBackdropPress={props.closeOnBackdropPress}
      detents={[...(props.detents ?? [])]}
      detent={detent()}
      testID={props.testID}
      popupStyle={{
        minWidth: props.side === "left" || props.side === "right"
          ? Math.min(props.size === "small" ? 240 : props.size === "large" ? 480 : 320, availableWidth()) : undefined,
        padding: props.size === "small" ? 12 : props.size === "large" ? 24 : 16,
        borderRadius: token("radius") as number,
        borderWidth: 1,
        borderColor: token("border"),
        backgroundColor: token("card"),
      }}
      footer={props.footer}
      onOpenChange={({ open: next, reason }) => {
        if (props.open === undefined) draft.set(next);
        props.onOpenChange?.(next, reason);
      }}
      onDetentChange={({ detent: next }) => {
        if (props.detent === undefined) draftDetent.set(next);
        props.onDetentChange?.(next);
      }}
      onCancel={() => props.onCancel?.()}
    >
      {props.title ? <Text class={tw(props.titleClass)} style={{ fontSize: 16, lineHeight: 22, fontWeight: "600", color: token("foreground") }}>{props.title}</Text> : null}
      {props.children}
    </BaseSheet>
  );
}

export interface AccordionOption {
  key: string;
  title: string;
  content: JSX.Element;
  disabled?: boolean;
}

export interface AccordionProps extends TailwindProps {
  reveal?: boolean;
  color?: ComponentColor;
  variant?: "outlined" | "filled" | "plain";
  size?: ControlSize;
  itemClass?: string;
  triggerClass?: string;
  labelClass?: string;
  panelClass?: string;
  openKeys?: readonly string[];
  defaultOpenKeys?: readonly string[];
  onOpenChange?: (openKeys: readonly string[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  options: readonly AccordionOption[];
  testID?: string;
}

export function Accordion(source: AccordionProps) {
  const props = useComponentStyles("Accordion", source, "itemClass", "triggerClass", "labelClass", "panelClass");
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  const outlined = () => !props.variant || props.variant === "outlined";
  const draft = signal<string[]>([...(props.defaultOpenKeys ?? [])]);
  const openKeys = () => props.openKeys ?? draft();
  return (
    <BaseAccordion
      class={tw(props)}
      value={[...openKeys()]}
      multiple={props.multiple}
      disabled={props.disabled}
      testID={props.testID}
      style={{ gap: 6 }}
      onChange={({ value }) => {
        if (props.openKeys === undefined) draft.set(value);
        props.onOpenChange?.(value);
      }}
    >
      {props.options.map((option) => (
        <AccordionItem
          class={tw(props.itemClass)}
          value={option.key}
          disabled={props.disabled || option.disabled}
          style={{ borderWidth: outlined() ? 1 : 0, borderBottomWidth: props.variant === "filled" ? 0 : 1,
            borderColor: props.color && openKeys().includes(option.key) ? palette().ink : token("border"),
            backgroundColor: props.variant === "filled" ? palette().fill : "transparent",
            borderRadius: props.variant === "plain" ? 0 : token("radius"), overflow: "hidden" }}
        >
          <AccordionHeader level={3} style={{ margin: 0 }}>
            <AccordionTrigger
              class={tw(props.triggerClass, !props.color && outlined() ? "expanded:bg-accent!" : undefined)}
              style={{ minHeight: theme.metrics.row[props.size ?? "medium"], paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
                backgroundColor: props.color && outlined() && openKeys().includes(option.key) ? palette().fill : undefined,
                flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
              accessibilityLabel={option.title}
            >
              <Text class={tw(props.labelClass)} style={{ fontSize: 13, fontWeight: "500",
                color: (props.color || props.variant === "filled") && openKeys().includes(option.key) ? palette().softInk : token("foreground") }}>{option.title}</Text>
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel class={tw(props.panelClass)} accessibilityLabel={option.title}
            reveal={!!props.reveal && theme.motion === "normal"} revealSpring={motionTokens.spring}
            style={{ padding: props.reveal ? 0 : 10 }}>
            {props.reveal ? <View style={{ padding: 10 }}>{option.content}</View> : option.content}
          </AccordionPanel>
        </AccordionItem>
      ))}
    </BaseAccordion>
  );
}

export interface ToolbarItem {
  id: string;
  label: string;
  disabled?: boolean;
  pressed?: boolean;
}

export interface ToolbarProps extends TailwindProps {
  color?: ComponentColor;
  variant?: "outlined" | "filled" | "text";
  size?: ControlSize;
  itemClass?: string;
  labelClass?: string;
  items: readonly ToolbarItem[];
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
  accessibilityLabel?: string;
  onAction?: (id: string) => void;
  onValueChange?: (id: string, pressed: boolean) => void;
  testID?: string;
}

export function Toolbar(source: ToolbarProps) {
  const props = useComponentStyles("Toolbar", source, "itemClass", "labelClass");
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  const height = () => theme.metrics.control[props.size ?? "medium"];
  return (
    <BaseToolbar
      class={tw(props)}
      axis={props.orientation ?? "horizontal"}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      style={{ flexDirection: props.orientation === "vertical" ? "column" : "row",
        flexWrap: props.orientation === "vertical" ? "nowrap" : "wrap", alignItems: "center", gap: 4 }}
    >
      {props.items.map((item) => (
        <ToolbarGroup>
          <BaseButton
            class={tw(props.itemClass, focusBorder + " disabled:opacity-50!")}
            selected={item.pressed}
            disabled={props.disabled || item.disabled}
            accessibilityLabel={item.label}
            onPress={() => {
              props.onAction?.(item.id);
              props.onValueChange?.(item.id, !item.pressed);
            }}
            style={{ height: height(), minWidth: height(), paddingHorizontal: 8, borderRadius: 4,
              borderWidth: !props.variant || props.variant === "outlined" ? 1 : 0,
              borderColor: item.pressed && props.color ? palette().ink : token("border"),
              backgroundColor: item.pressed ? (props.color ? palette().fill : token("accent"))
                : props.variant === "filled" ? token("muted") : "transparent", alignItems: "center", justifyContent: "center" }}
          >
            <Text class={tw(props.labelClass)} style={{ fontSize: 12,
              color: item.pressed && props.color ? palette().softInk : token("foreground") }}>{item.label}</Text>
          </BaseButton>
        </ToolbarGroup>
      ))}
    </BaseToolbar>
  );
}

export interface PaginationProps extends TailwindProps {
  color?: ComponentColor;
  size?: ControlSize;
  compact?: boolean;
  visiblePages?: number;
  pageSizeClass?: string;
  summaryClass?: string;
  itemClass?: string;
  page: number;
  pageSize?: number;
  pageSizes?: readonly number[];
  pageSizeLabel?: string;
  formatPageSize?: (size: number) => string;
  previousLabel?: string;
  nextLabel?: string;
  pageCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

export function Pagination(source: PaginationProps) {
  const i18n = useI18n();
  const props = useComponentStyles("Pagination", source, "pageSizeClass", "summaryClass", "itemClass");
  const theme = useTheme();
  const disabled = () => props.disabled || props.loading;
  const compact = () => props.compact ?? (availableWidth() < 600);
  const selectedClass = () => {
    if (!props.color) return "selected:bg-primary selected:text-primary-foreground";
    const palette = componentPalette(props.color, theme.appearance === "highContrast");
    return `selected:bg-[${palette.ink}] selected:text-[${palette.onSolid}]`;
  };
  return (
    <View style={{ maxWidth: "100%", flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }} class={tw(props)}>
      <If when={props.pageSize !== undefined && !!props.onPageSizeChange}>
        <Select
          class={props.pageSizeClass}
          testID={props.testID ? `${props.testID}-size` : undefined}
          accessibilityLabel={props.pageSizeLabel ?? i18n.t("pagination.size")}
          disabled={disabled()}
          value={String(props.pageSize)}
          items={(props.pageSizes ?? [10, 25, 50]).map((size) => ({
            value: String(size), title: props.formatPageSize?.(size) ?? String(size),
          }))}
          onChange={(value) => {
            if (value && !disabled()) props.onPageSizeChange?.(Number(value));
          }}
        />
      </If>
      <BasePagination
        compact={compact()}
        visiblePages={props.visiblePages}
        page={props.page}
        totalPages={Math.max(1, props.pageCount)}
        disabled={disabled()}
        accessibilityLabel={props.accessibilityLabel ?? i18n.t("pagination.label")}
        previousAccessibilityLabel={props.previousLabel ?? i18n.t("pagination.previous")}
        nextAccessibilityLabel={props.nextLabel ?? i18n.t("pagination.next")}
        renderItem={item => <Text>{item.kind === "previous" ? props.previousLabel ?? "‹"
          : item.kind === "next" ? props.nextLabel ?? "›" : item.kind === "ellipsis" ? "…" : String(item.page)}</Text>}
        testID={props.testID}
        style={{ gap: 4, alignItems: "center" }}
        itemClass={tw(props.itemClass, "bg-card text-foreground disabled:opacity-50 focus-visible:border-ring " + selectedClass())}
        itemStyle={{ height: theme.metrics.control[props.size ?? "medium"], minWidth: props.size ? theme.metrics.control[props.size] : 32,
          paddingHorizontal: 8, borderRadius: 4, borderWidth: 1, borderColor: token("border"), alignItems: "center", justifyContent: "center" }}
        onChange={({ page }) => props.onPageChange(page)}
      >
        <If when={compact()}>
          <Text class={tw(props.summaryClass)} style={{ ...typography.body,
            color: props.color ? componentPalette(props.color, theme.appearance === "highContrast").ink : theme.tokens.text }}>
            {props.page} / {Math.max(1, props.pageCount)}
          </Text>
        </If>
      </BasePagination>
    </View>
  );
}

export interface TableColumn {
  key: string;
  title: string;
  align?: "start" | "center" | "end";
  /** NSH 0.8.1 has no rowheader role. Use this cell as the accessible row name. */
  rowHeader?: boolean;
}

export interface TableRowValue {
  id: string;
  cells: readonly (string | number | boolean | null)[];
}

export interface TableProps extends TailwindProps {
  variant?: "plain" | "striped" | "bordered";
  size?: ControlSize;
  color?: ComponentColor;
  headerLabelClass?: string;
  oddRowClass?: string;
  captionClass?: string;
  footerClass?: string;
  renderCell?: (row: TableRowValue, column: TableColumn, index: number) => JSX.Element;
  headerClass?: string;
  rowClass?: string;
  cellClass?: string;
  labelClass?: string;
  columns: readonly TableColumn[];
  rows: readonly TableRowValue[];
  caption?: JSX.Element | string;
  accessibilityLabel?: string;
  footer?: JSX.Element | string;
  loading?: boolean;
  empty?: JSX.Element | string;
  testID?: string;
}

export function Table(source: TableProps) {
  const i18n = useI18n();
  const props = useComponentStyles("Table", source,
    "headerLabelClass", "oddRowClass", "captionClass", "footerClass", "headerClass", "rowClass", "cellClass", "labelClass");
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  const cellStyle = (index: number): ViewStyle => ({
    flex: 1, paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
    height: theme.metrics.row[props.size ?? "medium"], justifyContent: "center",
    ...(props.variant === "bordered" ? { borderColor: token("border"), borderTopWidth: 1,
      borderRightWidth: 1, borderLeftWidth: index === 0 ? 1 : 0 } : {}),
  });
  const rowName = (row: TableRowValue) => {
    const value = row.cells[props.columns.findIndex(column => column.rowHeader)];
    return value == null ? undefined : String(value);
  };
  return (
    <BaseTable class={tw(props)} testID={props.testID}
      style={props.variant === "bordered" ? { borderBottomWidth: 1, borderColor: token("border") } : undefined}
      accessibilityLabel={props.accessibilityLabel ?? (typeof props.caption === "string" ? props.caption : undefined)}>
      {props.caption ? (
        typeof props.caption === "string"
          ? <TableCaption class={tw(props.captionClass)}><Text style={{ color: token("foreground") }}>{props.caption}</Text></TableCaption>
          : <TableCaption class={tw(props.captionClass)}>{props.caption}</TableCaption>
      ) : null}
      <TableHeader class={tw(props.headerClass)} style={{ backgroundColor: props.color ? palette().fill : undefined }}>
        <TableRow>
          {props.columns.map((column, index) => (
            <TableHead accessibilityLabel={column.title} style={cellStyle(index)}>
              <Text class={tw(props.headerLabelClass, tw(props.labelClass))} style={{ textAlign: column.align ?? "start",
                fontSize: 12, fontWeight: "600", color: props.color ? palette().softInk : token("muted-foreground") }}>{column.title}</Text>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.loading ? (
          <TableRow><TableCell><Skeleton shape="text" count={1} /></TableCell></TableRow>
        ) : props.rows.length === 0 ? (
          <TableRow><TableCell>{props.empty != null && typeof props.empty !== "string"
            ? props.empty : <EmptyState title={props.empty ?? i18n.t("table.empty")} />}</TableCell></TableRow>
        ) : props.rows.map((row, index) => (
          <TableRow accessibilityLabel={rowName(row)} class={tw(index % 2 ? props.oddRowClass : undefined, tw(props.rowClass))}
            style={{ backgroundColor: props.variant === "striped" && index % 2 ? token("muted") : undefined }}
            testID={props.testID && `${props.testID}-row-${row.id}`}>
            {props.columns.map((column, columnIndex) => {
              const value = row.cells[columnIndex];
              return (
                <TableCell accessibilityLabel={value == null ? undefined : String(value)} class={tw(props.cellClass)} style={cellStyle(columnIndex)}>
                  {props.renderCell ? props.renderCell(row, column, columnIndex)
                    : <Text class={tw(props.labelClass)} style={{ textAlign: column.align ?? "start", fontSize: 13, color: token("foreground") }}>{value === null || value === undefined ? "" : String(value)}</Text>}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
      {props.footer ? (
        <TableFooter class={tw(props.footerClass)}>
          <TableRow>
            <TableCell>
              {typeof props.footer === "string" ? <Text style={{ color: token("foreground") }}>{props.footer}</Text> : props.footer}
            </TableCell>
          </TableRow>
        </TableFooter>
      ) : null}
    </BaseTable>
  );
}

export interface DataTableProps<T = unknown> extends TailwindProps, Pick<BaseDataTableProps<T>,
  "classes" | "cellClasses" | "rowClasses" | "renderCell" | "renderHeaderCell" | "stripe" |
  "cellSelectable" | "cellRangeSelectable" | "rowHeader" | "loopSelection" | "headerHeight" |
  "groups" | "rowSelectable" | "columnSelectable" | "resizableColumns" | "movableColumns" |
  "onColumnResize" | "onColumnMove" | "onContextMenu" | "onRowPress" | "onColumnPress" |
  "onVisibleColumnsChange" | "selectOnModifierPress" | "onDoublePress" |
  "hasMore" | "loadMoreThreshold" | "onLoadMore"> {
  size?: ControlSize;
  color?: ComponentColor;
  tableRef?: (table: DataTableRef) => void;
  columns: readonly DataTableColumn[];
  rows: readonly T[];
  /** Opt in to keyed visible text cells. Requires a table testID and unique, public row keys. */
  semanticRowKey?: (row: T) => string;
  rowCount?: number;
  rowHeight?: number;
  accessibilityLabel?: string;
  dataStart?: number;
  onVisibleRowsChange?: (range: import("nsh/base").DataTableRange) => void;
  selection?: DataTableSelection | null;
  defaultSelection?: DataTableSelection | null;
  onSelectionChange?: (selection: DataTableSelection | null) => void;
  onActivate?: (row: number) => void;
  sortKey?: string;
  sortDirection?: "ascending" | "descending";
  onSortChange?: (key: string, direction: "ascending" | "descending" | null) => void;
  loading?: boolean;
  empty?: JSX.Element;
  testID?: string;
  style?: import("nsh").ViewStyle;
}

export function DataTable<T>(source: DataTableProps<T>) {
  const props = useComponentStyles("DataTable", source, "classes");
  const theme = useTheme();
  const i18n = useI18n();
  // NSH 0.11 splits frozen columns into separate rows. Keep the real
  // renderers virtualized, and identify each cell using its bound record.
  function semanticCell(cell: DataTableCell) {
    const column = props.columns[cell.column];
    const record = () => props.rows[cell.row - (props.dataStart ?? 0)];
    const key = () => record() == null ? undefined : props.semanticRowKey?.(record());
    const id = () => {
      const row = key();
      return props.testID && row != null && !props.loading
        ? gridCellID({ grid: props.testID, row, column: cell.key }) : undefined;
    };
    return <Text testID={id()} accessibilityLabel={cell.text}
      accessibilityDescription={id() ? key() + " · " + (column.title ?? cell.key) : undefined}
      style={{ ...typography.body, numberOfLines: 1, paddingHorizontal: 8, textAlign: column.align ?? "start",
        color: token(cell.selected ? "accent-foreground" : "foreground") }}>{cell.text}</Text>;
  }
  // The native sort icon has no accessible name. Replace just that action
  // in keyed mode, keeping the column header and the resize handle native.
  const keyed = () => !!props.semanticRowKey && !!props.testID;
  const namedSort = () => keyed() && !props.renderHeaderCell && !!props.onSortChange
    && props.columns.some(column => column.sortable);
  function semanticHeader(header: DataTableHeaderCell) {
    const column = props.columns[header.column];
    const title = <Text style={{ ...typography.body, fontWeight: "600", flex: 1, numberOfLines: 1,
      textAlign: column.align ?? "start", color: token("foreground") }}>{header.title}</Text>;
    const direction = () => props.sortKey === header.key ? props.sortDirection : null;
    const next = () => direction() === "ascending" ? "descending" : direction() === "descending" ? null : "ascending";
    return <View style={{ flexDirection: "row", paddingHorizontal: 8, alignItems: "center", flex: 1 }}>
      {title}
      {column.sortable ? <BaseButton class={focusBorder} testID={"sort:" + header.key}
        accessibilityLabel={i18n.t("grid." + (next() ?? "unsort"), { column: header.title })}
        style={{ width: 24, alignItems: "center", justifyContent: "center", height: "100%" }}
        hoverStyle={{ backgroundColor: token("muted") }}
        onPress={() => props.onSortChange?.(next() ? header.key : "", next())}>
        <Text accessibilityElementsHidden style={{ color: token("foreground"), fontSize: 14 }}>
          {direction() === "ascending" ? "↑" : direction() === "descending" ? "↓" : "↕"}
        </Text>
      </BaseButton> : null}
    </View>;
  }
  const styles = () => {
    const defaults = dataTableStyles();
    if (!props.color) return defaults;
    const palette = componentPalette(props.color, theme.appearance === "highContrast");
    const selected = { backgroundColor: palette.fill, color: palette.softInk };
    return { ...defaults, rowSelected: selected, cellSelected: selected, selectionOutline: { borderColor: palette.ink } };
  };
  const draftSelection = signal<DataTableSelection | null>(props.defaultSelection ?? null);
  const selection = () => props.selection === undefined ? draftSelection() : props.selection;
  return (
    <BaseDataTable<T>
      class={tw(props)}
      ref={(table) => props.tableRef?.(table)}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={props.style ?? { flex: 1 }}
      columns={namedSort() ? props.columns.map(c => c.sortable ? { ...c, sortable: false } : c) : [...props.columns]}
      groups={props.groups}
      resizableColumns={props.resizableColumns}
      movableColumns={props.movableColumns}
      onColumnResize={props.onColumnResize}
      onColumnMove={props.onColumnMove}
      onRowPress={props.onRowPress}
      onColumnPress={props.onColumnPress}
      onContextMenu={props.onContextMenu}
      onVisibleColumnsChange={props.onVisibleColumnsChange}
      selectOnModifierPress={props.selectOnModifierPress}
      data={props.rows as T[]}
      dataStart={props.dataStart}
      rowCount={props.rowCount}
      onVisibleRowsChange={props.onVisibleRowsChange ? ({ range }) => props.onVisibleRowsChange?.(range) : undefined}
      styles={styles()}
      classes={props.classes && Object.fromEntries(Object.entries(props.classes).map(([key, value]) => [key, tw(value ?? undefined)]))}
      rowClasses={props.rowClasses?.map(value => tw(value) ?? "")}
      cellClasses={props.cellClasses?.map(cell => ({ ...cell, class: tw(cell.class) ?? "" }))}
      renderCell={props.renderCell ?? (keyed() ? semanticCell : undefined)}
      renderHeaderCell={namedSort() ? semanticHeader : props.renderHeaderCell}
      stripe={props.stripe}
      cellSelectable={props.cellSelectable}
      cellRangeSelectable={props.cellRangeSelectable}
      loopSelection={props.loopSelection}
      rowHeader={props.rowHeader}
      hasMore={props.hasMore}
      loadMoreThreshold={props.loadMoreThreshold}
      onLoadMore={props.onLoadMore}
      headerHeight={props.headerHeight ?? theme.metrics.row[props.size ?? "medium"]}
      rowHeight={props.rowHeight ?? theme.metrics.row[props.size ?? "medium"]}
      empty={props.empty}
      loading={props.loading}
      loadingView={<Skeleton shape="row" count={5} />}
      rowSelectable={props.rowSelectable ?? true}
      columnSelectable={props.columnSelectable}
      selection={selection()}
      sort={props.sortKey ? { key: props.sortKey, direction: props.sortDirection } : null}
      onSelectionChange={({ selection: next }) => {
        if (props.selection === undefined) draftSelection.set(next);
        props.onSelectionChange?.(next);
      }}
      onDoublePress={({ target }) => {
        props.onDoublePress?.({ target });
        if (target.row != null) props.onActivate?.(target.row);
      }}
      onRowActivate={({ row }) => props.onActivate?.(row)}
      onSortChange={({ sort }) => props.onSortChange?.(sort?.key ?? "", sort?.direction ?? null)}
    />
  );
}

export interface TreeProps extends TailwindProps {
  size?: ControlSize;
  color?: ComponentColor;
  indent?: number;
  itemClass?: string;
  labelClass?: string;
  items: readonly TreeItem[];
  expandedKeys?: readonly string[];
  defaultExpandedKeys?: readonly string[];
  selectedKey?: string | null;
  defaultSelectedKey?: string | null;
  onExpandedChange?: (expandedKeys: readonly string[]) => void;
  onSelectionChange?: (selectedKey: string | null) => void;
  onActivate?: (selectedKey: string) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: import("nsh").ViewStyle;
}

export function Tree(source: TreeProps) {
  const props = useComponentStyles("Tree", source, "itemClass", "labelClass");
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  const draftExpanded = signal<string[]>([...(props.defaultExpandedKeys ?? [])]);
  const draftSelected = signal<string | null>(props.defaultSelectedKey ?? null);
  const expanded = () => props.expandedKeys ?? draftExpanded();
  const selected = () => props.selectedKey === undefined ? draftSelected() : props.selectedKey;
  return (
    <BaseTree
      class={tw(props)}
      testID={props.testID}
      items={[...props.items]}
      expanded={[...expanded()]}
      selected={selected()}
      itemClass={tw(props.itemClass, "selected:bg-accent focus-visible:border-ring disabled:opacity-50")}
      itemStyle={{ height: theme.metrics.row[props.size ?? "medium"], justifyContent: "center", borderWidth: 1, borderColor: "transparent" }}
      renderItem={({ id, label, folder, depth }) => (
        <Text class={tw(props.labelClass)} style={{ paddingLeft: depth * (props.indent ?? 16) + 4,
          color: props.color && selected() === id ? palette().softInk : token("foreground") }}>
          {folder ? (expanded().includes(id) ? "▾ " : "▸ ") : "   "}{label}
        </Text>
      )}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      style={props.style}
      onExpandedChange={({ expanded: next }) => {
        if (props.expandedKeys === undefined) draftExpanded.set(next);
        props.onExpandedChange?.(next);
      }}
      onSelectedChange={({ selected: next }) => {
        if (props.selectedKey === undefined) draftSelected.set(next);
        props.onSelectionChange?.(next);
      }}
      onAction={({ id }) => props.onActivate?.(id)}
    />
  );
}

interface ListOptions<T> extends TailwindProps, Pick<import("nsh").ListProps<T>,
  "header" | "footer" | "separator" | "onLoadMore" | "loadMoreThreshold" | "initialScrollIndex" | "initialScrollAtEnd"> {
  contentClass?: string;
  items: readonly T[];
  /** NSH 0.8.1 Web reuses cells by position on replacement, even with a key. */
  getItemKey?: (item: T, index: number) => string;
  loading?: boolean;
  empty?: JSX.Element;
  estimatedItemSize?: number;
  testID?: string;
  style?: import("nsh").ViewStyle;
}

export type ListProps<T> = ListOptions<T> & (
  /** Mount once per native cell. Bind the accessors in JSX and keep per-item state keyed by ID. */
  | { renderCell: import("nsh").ListProps<T>["children"]; renderItem?: never }
  /** Value-based compatibility path. Recreate row content when its item or index changes. */
  | { renderItem: (item: T, index: number) => JSX.Element; renderCell?: never }
);

export function List<T>(source: ListProps<T>) {
  const props = useComponentStyles("List", source, "contentClass");
  const renderCell = props.renderCell ?? ((item, index) => {
    const content = () => props.renderItem!(item(), index());
    // Keep the value-based renderer in its own reactive scope. The native
    // separator wrapper runs on every splice even for unchanged rows.
    return "separator" in props ? <View>{content()}</View> : content;
  });
  // NSH installs a separator cell when the prop exists, even for undefined.
  // Omit the key for ordinary lists so replacement preserves untouched rows.
  const slots = "separator" in props ? { get separator() { return props.separator; } } : {};
  return (
    <BaseList
      header={props.header}
      footer={props.footer}
      {...slots}
      onLoadMore={props.onLoadMore}
      loadMoreThreshold={props.loadMoreThreshold}
      initialScrollIndex={props.initialScrollIndex}
      initialScrollAtEnd={props.initialScrollAtEnd}
      contentClass={tw(props.contentClass)}
      class={tw(props)}
      role="list"
      each={props.items}
      keyExtractor={props.getItemKey}
      estimatedItemSize={props.estimatedItemSize}
      testID={props.testID}
      style={props.style}
      empty={props.loading ? <Skeleton shape="row" count={3} /> : props.empty}
      children={renderCell}
    />
  );
}

export interface EmptyStateProps extends TailwindProps {
  color?: ComponentColor;
  size?: ControlSize;
  variant?: "plain" | "filled" | "outlined";
  actionLabelClass?: string;
  titleClass?: string;
  descriptionClass?: string;
  actionClass?: string;
  icon?: JSX.Element;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  loading?: boolean;
  testID?: string;
}

export function EmptyState(source: EmptyStateProps) {
  const props = useComponentStyles("EmptyState", source,
    "actionLabelClass", "titleClass", "descriptionClass", "actionClass");
  const i18n = useI18n();
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  return (
    <View testID={props.testID} role="group" class={tw(props)} accessibilityState={{ busy: props.loading }}
      style={{ minHeight: props.size === "small" ? 80 : props.size === "large" ? 160 : 120,
        alignItems: "center", justifyContent: "center", gap: 6, padding: props.size === "small" ? 8 : 16,
        backgroundColor: props.variant === "filled" ? palette().fill : undefined,
        borderWidth: props.variant === "outlined" ? 1 : 0, borderRadius: token("radius"),
        borderColor: props.color ? palette().ink : token("border") }}>
      {props.icon}
      <Text class={tw(props.titleClass)} style={{ fontSize: 14, fontWeight: "600",
        color: props.color ? palette().softInk : token("foreground") }}>{props.loading ? i18n.t("common.loading") : props.title}</Text>
      {props.description ? <Text class={tw(props.descriptionClass)} style={{ fontSize: 12, color: token("muted-foreground") }}>{props.description}</Text> : null}
      {props.actionLabel ? (
        <Button class={props.actionClass} labelClass={props.actionLabelClass} appearance="secondary"
          color={props.color} size={props.size} disabled={props.loading || !props.onAction}
          label={props.actionLabel} onPress={() => props.onAction?.()} />
      ) : null}
    </View>
  );
}

export interface SkeletonProps extends TailwindProps {
  color?: ComponentColor;
  widths?: readonly (number | `${number}%`)[];
  round?: boolean;
  itemClass?: string;
  shape?: "text" | "row" | "circle" | "rect";
  count?: number;
  animated?: boolean;
  size?: number;
  testID?: string;
}

export function Skeleton(source: SkeletonProps) {
  const props = useComponentStyles("Skeleton", source, "itemClass");
  const theme = useTheme();
  const size = () => props.size ?? (props.shape === "text" ? 12 : props.shape === "circle" ? 32 : 40);
  const background = () => props.color ? componentPalette(props.color, theme.appearance === "highContrast").fill : token("muted");
  return (
    <View testID={props.testID} style={{ gap: 6 }}
      class={tw(props, props.animated && theme.motion === "normal" ? "animate-pulse" : undefined)}>
      {Array.from({ length: props.count ?? props.widths?.length ?? 1 }).map((_, index) => (
        <View
          accessibilityElementsHidden class={tw(props.itemClass)}
          style={{ width: props.shape === "circle" ? size() : props.widths?.[index] ?? (props.shape === "text" ? 160 : "100%"),
            height: size(), borderRadius: props.shape === "circle" || props.round ? size() / 2 : 4,
            backgroundColor: background() }}
        />
      ))}
    </View>
  );
}

export { ResizablePanel, ResizablePanelGroup, SplitView } from "../layout/layout";
export type { ResizablePanelGroupProps, ResizablePanelProps, SplitViewProps } from "../layout/layout";

export type ToastTone = "neutral" | "success" | "warning" | "danger";

export interface ToastRecord extends MessageAppearance {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
  actionLabel?: string;
  duration?: number;
  status?: ToastTransitionStatus;
  /** A new presentation even when show() replaces an existing id. */
  readonly instance?: number;
}

export function createToastStore(initialMaxVisible = 3, onExpire?: (id: string) => void) {
  const manager = new ToastManager();
  const items = signal<(ToastRecord & ToastEntry)[]>([]);
  const maxVisible = signal(initialMaxVisible);
  let sequence = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let paused = false;
  let disposed = false;

  const sync = () => items.set(manager.visible(maxVisible()).map(({ id, value, status }) => ({
    ...(value as ToastRecord), id, value, status,
  })));
  const stopTimer = () => {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
  };
  const advance = () => {
    if (disposed) return;
    const result = manager.advance(paused);
    if (result.changed) sync();
    if (manager.isEmpty()) stopTimer();
    for (const id of result.ending) onExpire?.(id);
  };
  const dismiss = (id: string) => {
    if (disposed || !manager.dismiss(id)) return false;
    sync();
    return true;
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stopTimer();
    manager.dispose();
    items.set([]);
  };
  cleanup(dispose);

  return {
    items,
    maxVisible,
    show(input: Omit<ToastRecord, "id" | "status" | "instance"> & { id?: string }): string {
      if (disposed) throw new Error("Toast store disposed");
      const instance = ++sequence;
      const id = input.id ?? `toast-${instance}`;
      manager.push(id, { ...input, instance }, { timeout: input.duration ?? 4000 });
      sync();
      timer ??= setInterval(advance, 50);
      return id;
    },
    dismiss,
    dismissAll() {
      if (disposed) return;
      manager.dismissAll();
      sync();
      // Keep advancing until the last exit transition has completed.
    },
    pause(next: boolean) {
      if (disposed || paused === next) return;
      // Account for the partial interval on the old clock before switching.
      advance();
      paused = next;
    },
    dispose,
    get disposed() { return disposed; },
  };
}

export interface ToastProps extends TailwindProps, MessageAppearance {
  actionLabelClass?: string;
  titleClass?: string;
  descriptionClass?: string;
  actionClass?: string;
  tone?: ToastTone;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  testID?: string;
}

export function Toast(source: ToastProps) {
  const props = useComponentStyles("Toast", source,
    "actionLabelClass", "titleClass", "descriptionClass", "actionClass");
  const colors = useMessageColors(props, () => props.tone === "danger" ? "danger" : props.tone === "warning" ? "gold"
    : props.tone === "success" ? "green" : "default");
  const custom = () => props.color || props.variant;
  const background = () => custom() ? colors().background : props.tone === "danger" ? token("destructive")
    : props.tone === "success" ? token("primary")
      : props.tone === "warning" ? token("accent")
        : token("popover");
  const text = () => custom() ? colors().text : props.tone === "danger" ? token("destructive-foreground")
    : props.tone === "success" ? token("primary-foreground") : token("foreground");
  return (
    <View
      testID={props.testID}
      role="alert" class={tw(props)}
      accessibilityLabel={[props.title, props.description].filter(Boolean).join(". ")}
      style={{
        minWidth: Math.min(280, availableWidth(16)),
        maxWidth: Math.min(420, availableWidth(16)),
        padding: 12,
        gap: 4,
        borderRadius: token("radius") as number,
        borderWidth: 1,
        borderColor: custom() ? colors().border : token("border"),
        backgroundColor: background(),
      }}
    >
      <Text class={tw(props.titleClass)} style={{ fontSize: 13, fontWeight: "600", color: text() }}>{props.title}</Text>
      {props.description ? <Text class={tw(props.descriptionClass)} style={{ fontSize: 12, color: text() }}>{props.description}</Text> : null}
      {props.actionLabel ? (
        <BaseButton class={tw(props.actionClass)} accessibilityLabel={props.actionLabel} onPress={() => props.onAction?.()} style={{ height: 28, alignSelf: "flex-end", justifyContent: "center", paddingHorizontal: 8 }}>
          <Text class={tw(props.actionLabelClass)} style={{ fontSize: 12, fontWeight: "600", color: text() }}>{props.actionLabel}</Text>
        </BaseButton>
      ) : null}
    </View>
  );
}

export interface ToastStackProps extends TailwindProps, MessageAppearance {
  titleClass?: string;
  descriptionClass?: string;
  actionClass?: string;
  actionLabelClass?: string;
  itemClass?: string;
  items: readonly ToastRecord[];
  maxVisible?: number;
  position?: "topLeft" | "topRight" | "bottomLeft" | "bottomRight";
  onDismiss?: (id: string) => void;
  onAction?: (id: string) => void;
  onPauseChange?: (paused: boolean) => void;
  testID?: string;
}

export function ToastStack(source: ToastStackProps) {
  const props = useComponentStyles("ToastStack", source,
    "titleClass", "descriptionClass", "actionClass", "actionLabelClass", "itemClass");
  return (
    <BaseToastStack
      class={tw(props)}
      placement={props.position ?? "bottomRight"}
      testID={props.testID}
      style={{ position: "absolute", right: 16, bottom: 16, width: Math.min(320, availableWidth(16)) }}
      onExpandedChange={({ expanded }) => props.onPauseChange?.(expanded)}
      onCancel={() => {
        const newest = props.items.filter(item => item.status !== "ending").at(-1);
        if (newest) props.onDismiss?.(newest.id);
      }}
    >
      <Each of={props.items} key={(item: ToastRecord) => item.instance ?? item.id}>
        {(item) => {
          let handled = false;
          const dismiss = (action: boolean) => {
            if (handled || item().status === "ending") return;
            handled = true;
            const id = item().id;
            props.onDismiss?.(id);
            if (action) props.onAction?.(id);
          };
          return (
            <BaseToast
              transitionStatus={item().status}
              accessibilityLabel={[item().title, item().description].filter(Boolean).join(". ")}
              onDismissRequest={() => dismiss(false)}
            >
              <Toast
                class={props.itemClass}
                color={item().color ?? props.color}
                variant={item().variant ?? props.variant}
                titleClass={props.titleClass}
                descriptionClass={props.descriptionClass}
                actionClass={props.actionClass}
                actionLabelClass={props.actionLabelClass}
                tone={item().tone}
                title={item().title}
                description={item().description}
                actionLabel={item().actionLabel}
                onAction={() => dismiss(true)}
              />
            </BaseToast>
          );
        }}
      </Each>
    </BaseToastStack>
  );
}
