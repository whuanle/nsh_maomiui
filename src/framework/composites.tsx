import { dataTableStyles, useTheme, typography } from "./theme";
import { Button, Select } from "./controls";
import { useI18n } from "./i18n";
import type { JSX } from "nsh";
import { List as BaseList, cleanup, signal, Text, token, View } from "nsh";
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
  ResizablePanel as BaseResizablePanel,
  ResizablePanelGroup as BaseResizablePanelGroup,
  Sheet as BaseSheet,
  SplitView as BaseSplitView,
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
  type ColumnVisibility,
  type DataTableColumn,
  type DataTableRef,
  type DataTableSelection,
  type OpenChangeReason,
  type SheetDetent,
  type ToastEntry,
  type ToastTransitionStatus,
  type TreeItem,
} from "nsh/base";
import { Window as BaseWindow, type WindowCloseCause, type WindowOptions } from "nsh/desktop";

export interface TooltipProps {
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

export function Tooltip(props: TooltipProps) {
  const bubble = () => (
    <BaseTooltip
      open={props.open}
      defaultOpen={props.defaultOpen}
      placement={props.placement ?? "top"}
      delay={props.delay}
      disabled={props.disabled}
      onOpenChange={({ open, reason }) => props.onOpenChange?.(open, reason)}
      style={{
        maxWidth: 260,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: token("border"),
        backgroundColor: token("foreground"),
      }}
    >
      <Text style={{ ...typography.body, color: token("background") }}>{props.label}</Text>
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

export interface TabsProps<T extends string = string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly TabOption<T>[];
  orientation?: "horizontal" | "vertical";
  disabledKeys?: readonly T[];
  accessibilityLabel?: string;
  testID?: string;
  renderPanel?: (value: T) => JSX.Element;
}

export function Tabs<T extends string>(props: TabsProps<T>) {
  const disabledKeys = props.disabledKeys ?? [];
  const selectedCount = props.options.filter((option) => option.key === props.value).length;
  return (
    <View style={{ gap: 8 }}>
      <BaseTabs
        orientation={props.orientation ?? "horizontal"}
        accessibilityLabel={props.accessibilityLabel}
        testID={props.testID}
        indicatorStyle={{
          top: 3,
          bottom: 3,
          borderRadius: token("radius") as number,
          borderWidth: 1,
          borderColor: token("border"),
          backgroundColor: token("card"),
        }}
        style={{
          minHeight: 36,
          flexDirection: props.orientation === "vertical" ? "column" : "row",
          gap: 2,
          padding: 3,
          borderRadius: token("radius") as number,
          backgroundColor: token("muted"),
          alignSelf: props.orientation === "vertical" ? "flex-start" : "stretch",
        }}
      >
        {props.options.map((option) => {
          const selected = option.key === props.value;
          const disabled = option.disabled || disabledKeys.includes(option.key);
          return (
            <Tab
              selected={selected}
              disabled={disabled}
              onPress={() => {
                if (!disabled) props.onValueChange(option.key);
              }}
              accessibilityLabel={option.label}
              style={{
                minHeight: 30,
                minWidth: props.orientation === "vertical" ? 120 : 100,
                paddingHorizontal: 10,
                borderRadius: token("radius") as number,
                borderWidth: 1,
                borderColor: "transparent",
                alignItems: "center",
                justifyContent: "center",
              }}
              hoverStyle={disabled || selected ? undefined : { backgroundColor: token("accent") }}
              activeStyle={disabled ? undefined : { opacity: 0.72 }}
              focusVisibleStyle={{ borderColor: token("ring"), outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
              disabledStyle={{ opacity: 0.5 }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: selected ? "600" : "500",
                  color: selected ? token("foreground") : token("muted-foreground"),
                }}
              >
                {option.label}
              </Text>
            </Tab>
          );
        })}
      </BaseTabs>
      {selectedCount > 0 && props.renderPanel ? props.renderPanel(props.value) : null}
    </View>
  );
}

export type OverlayCloseReason = OpenChangeReason;
export type DialogCloseReason = "confirm" | "cancelPress" | "cancel" | "backdropPress" | "swipe";
export type WindowCloseReason = WindowCloseCause;

export interface PopoverProps {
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

export function Popover(props: PopoverProps) {
  const draft = signal(props.defaultOpen ?? false);
  const open = () => !props.disabled && (props.open ?? draft());
  return (
    <BasePopover
      open={open()}
      defaultOpen={props.defaultOpen}
      placement={props.placement}
      align={props.align}
      offset={props.offset}
      trigger={props.trigger}
      testID={props.testID}
      popupStyle={{
        minWidth: 220,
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
  id: string;
  label: string;
  disabled?: boolean;
  destructive?: boolean;
  checked?: boolean;
}

export interface MenuProps {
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

function MenuItems(props: Pick<MenuProps, "items" | "disabled" | "onSelect">) {
  return props.items.map((item) => (
    <MenuItem
      disabled={props.disabled || item.disabled}
      destructive={item.destructive}
      checked={item.checked}
      onSelect={() => props.onSelect?.(item.id)}
      style={{ height: 32, paddingHorizontal: 8, justifyContent: "center", borderRadius: 4 }}
    >
      <Text style={{ fontSize: 13, color: item.destructive ? token("destructive") : token("foreground") }}>{item.label}</Text>
    </MenuItem>
  ));
}

export type ContextMenuProps = Omit<MenuProps, "placement" | "align">;

export function ContextMenu(props: ContextMenuProps) {
  const draft = signal(props.defaultOpen ?? false);
  return (
    <BaseContextMenu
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
      <MenuItems items={props.items} disabled={props.disabled} onSelect={props.onSelect} />
    </BaseContextMenu>
  );
}

function menuStyle() {
  return {
    minWidth: 180,
    padding: 4,
    borderRadius: token("radius"),
    borderWidth: 1,
    borderColor: token("border"),
    backgroundColor: token("popover"),
  };
}

export function Menu(props: MenuProps) {
  const draft = signal(props.defaultOpen ?? false);
  const open = () => !props.disabled && (props.open ?? draft());
  return (
    <BaseMenu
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
      <MenuItems items={props.items} disabled={props.disabled} onSelect={props.onSelect} />
    </BaseMenu>
  );
}

export interface DialogProps {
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

export function Dialog(props: DialogProps) {
  const theme = useTheme();
  const draft = signal(props.defaultOpen ?? false);
  const open = () => props.open ?? draft();
  const i18n = useI18n();
  const close = (reason: DialogCloseReason) => {
    if (!open()) return;
    if (props.open === undefined) draft.set(false);
    if (reason === "confirm") props.onConfirm?.();
    else props.onCancel?.();
    props.onOpenChange?.(false, reason);
  };
  return (
    <BaseDialog
      open={open()}
      role={props.role ?? "dialog"}
      testID={props.testID}
      accessibilityLabel={props.title}
      accessibilityDescription={props.description}
      backdropStyle={{ backgroundColor: "rgba(0,0,0,0.35)" }}
      style={{
        margin: "auto",
        width: 380,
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
      {props.title ? <Text style={{ fontSize: 16, lineHeight: 22, fontWeight: "600", color: token("foreground") }}>{props.title}</Text> : null}
      {props.description ? <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{props.description}</Text> : null}
      {props.children}
      <If when={!!props.onConfirm}>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Button appearance="secondary" label={props.cancelLabel ?? i18n.t("common.cancel")} onPress={() => close("cancelPress")} />
          <Button appearance={props.destructive ? "danger" : "primary"} label={props.confirmLabel ?? i18n.t("common.confirm")} onPress={() => close("confirm")} />
        </View>
      </If>
    </BaseDialog>
  );
}

export interface SheetProps {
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
  testID?: string;
}

export function Sheet(props: SheetProps) {
  const draft = signal(props.defaultOpen ?? false);
  const draftDetent = signal<SheetDetent | null>(props.detents?.[0] ?? null);
  const open = () => props.open ?? draft();
  const detent = () => props.detent ?? draftDetent();
  return (
    <BaseSheet
      open={open()}
      defaultOpen={props.defaultOpen}
      side={props.side ?? "bottom"}
      accessibilityLabel={props.title}
      grabber={props.grabber}
      detents={[...(props.detents ?? [])]}
      detent={detent()}
      testID={props.testID}
      popupStyle={{
        minWidth: props.side === "left" || props.side === "right" ? 320 : undefined,
        padding: 16,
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
      {props.title ? <Text style={{ fontSize: 16, lineHeight: 22, fontWeight: "600", color: token("foreground") }}>{props.title}</Text> : null}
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

export interface AccordionProps {
  openKeys?: readonly string[];
  defaultOpenKeys?: readonly string[];
  onOpenChange?: (openKeys: readonly string[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  options: readonly AccordionOption[];
  testID?: string;
}

export function Accordion(props: AccordionProps) {
  const draft = signal<string[]>([...(props.defaultOpenKeys ?? [])]);
  const openKeys = () => props.openKeys ?? draft();
  return (
    <BaseAccordion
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
          value={option.key}
          disabled={props.disabled || option.disabled}
          style={{ borderWidth: 1, borderColor: token("border"), borderRadius: token("radius") as number, overflow: "hidden" }}
        >
          <AccordionHeader level={3} style={{ margin: 0 }}>
            <AccordionTrigger
              expandedStyle={{ backgroundColor: token("accent") }}
              style={{ minHeight: 36, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
              accessibilityLabel={option.title}
            >
              <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>{option.title}</Text>
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel accessibilityLabel={option.title} style={{ padding: 10 }}>
            {option.content}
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

export interface ToolbarProps {
  items: readonly ToolbarItem[];
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
  accessibilityLabel?: string;
  onAction?: (id: string) => void;
  onValueChange?: (id: string, pressed: boolean) => void;
  testID?: string;
}

export function Toolbar(props: ToolbarProps) {
  return (
    <BaseToolbar
      axis={props.orientation ?? "horizontal"}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      style={{ flexDirection: props.orientation === "vertical" ? "column" : "row", alignItems: "center", gap: 4 }}
    >
      {props.items.map((item) => (
        <ToolbarGroup>
          <BaseButton
            selected={item.pressed}
            disabled={props.disabled || item.disabled}
            accessibilityLabel={item.label}
            onPress={() => {
              props.onAction?.(item.id);
              props.onValueChange?.(item.id, !item.pressed);
            }}
            style={{ height: 32, minWidth: 32, paddingHorizontal: 8, borderRadius: 4, borderWidth: 1, borderColor: token("border"), backgroundColor: item.pressed ? token("accent") : "transparent", alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ fontSize: 12, color: token("foreground") }}>{item.label}</Text>
          </BaseButton>
        </ToolbarGroup>
      ))}
    </BaseToolbar>
  );
}

export interface PaginationProps {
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

export function Pagination(props: PaginationProps) {
  const theme = useTheme();
  const disabled = () => props.disabled || props.loading;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
      <If when={props.pageSize !== undefined && !!props.onPageSizeChange}>
        <Select
          testID={props.testID ? `${props.testID}-size` : undefined}
          accessibilityLabel={props.pageSizeLabel ?? "Page size"}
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
        page={props.page}
        totalPages={Math.max(1, props.pageCount)}
        disabled={disabled()}
        accessibilityLabel={props.accessibilityLabel ?? "Pagination"}
        previousAccessibilityLabel={props.previousLabel}
        nextAccessibilityLabel={props.nextLabel}
        testID={props.testID}
        style={{ gap: 4 }}
        itemClass="bg-card text-foreground selected:bg-primary selected:text-primary-foreground disabled:opacity-50 focus-visible:border-ring"
        itemStyle={{ height: theme.metrics.control.medium, minWidth: 32, paddingHorizontal: 8, borderRadius: 4, borderWidth: 1, borderColor: token("border"), alignItems: "center", justifyContent: "center" }}
        onChange={({ page }) => props.onPageChange(page)}
      />
    </View>
  );
}

export interface WindowAdapterProps {
  id: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: WindowCloseReason) => void;
  onClosed?: (reason: WindowCloseReason) => void;
  title?: string;
  kind?: "normal" | "dialog" | "panel" | "popup" | "overlay";
  parent?: string;
  modal?: boolean;
  defaultSize?: { width: number; height: number };
  restoreBounds?: boolean;
  children?: JSX.Element;
  testID?: string;
}

export function WindowAdapter(props: WindowAdapterProps) {
  const draft = signal(props.defaultOpen ?? true);
  const open = () => props.open ?? draft();
  const options: WindowOptions = {
    id: props.id,
    kind: props.kind,
    parent: props.parent,
    modal: props.modal,
    defaultSize: props.defaultSize,
    restoreBounds: props.restoreBounds,
    title: props.title,
  };
  return (
    <BaseWindow
      {...options}
      open={open()}
      onOpenChange={({ open: next, reason }) => {
        if (props.open === undefined) draft.set(next);
        props.onOpenChange?.(next, reason);
        if (!next) props.onClosed?.(reason);
      }}
    >
      {props.children}
    </BaseWindow>
  );
}

export interface TableColumn {
  key: string;
  title: string;
  align?: "start" | "center" | "end";
}

export interface TableRowValue {
  id: string;
  cells: readonly (string | number | boolean | null)[];
}

export interface TableProps {
  columns: readonly TableColumn[];
  rows: readonly TableRowValue[];
  caption?: JSX.Element | string;
  footer?: JSX.Element | string;
  loading?: boolean;
  empty?: JSX.Element | string;
  testID?: string;
}

export function Table(props: TableProps) {
  const theme = useTheme();
  return (
    <BaseTable testID={props.testID} accessibilityLabel={typeof props.caption === "string" ? props.caption : undefined}>
      {props.caption ? (
        typeof props.caption === "string"
          ? <TableCaption><Text>{props.caption}</Text></TableCaption>
          : <TableCaption>{props.caption}</TableCaption>
      ) : null}
      <TableHeader>
        <TableRow>
          {props.columns.map((column) => (
            <TableHead style={{ paddingHorizontal: theme.metrics.paddingX.medium, height: theme.metrics.row.medium, justifyContent: "center" }}>
              <Text style={{ textAlign: column.align ?? "start", fontSize: 12, fontWeight: "600", color: token("muted-foreground") }}>{column.title}</Text>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.loading ? (
          <TableRow><TableCell><Skeleton shape="text" count={1} /></TableCell></TableRow>
        ) : props.rows.length === 0 ? (
          <TableRow><TableCell><EmptyState title={typeof props.empty === "string" ? props.empty : "No data"} /></TableCell></TableRow>
        ) : props.rows.map((row) => (
          <TableRow>
            {props.columns.map((column, columnIndex) => {
              const value = row.cells[columnIndex];
              return (
                <TableCell style={{ paddingHorizontal: theme.metrics.paddingX.medium, height: theme.metrics.row.medium, justifyContent: "center" }}>
                  <Text style={{ textAlign: column.align ?? "start", fontSize: 13, color: token("foreground") }}>{value === null || value === undefined ? "" : String(value)}</Text>
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
      {props.footer ? (
        <TableFooter>
          <TableRow>
            <TableCell>
              {typeof props.footer === "string" ? <Text>{props.footer}</Text> : props.footer}
            </TableCell>
          </TableRow>
        </TableFooter>
      ) : null}
    </BaseTable>
  );
}

export interface DataTableProps<T = unknown> {
  tableRef?: (table: DataTableRef) => void;
  columns: readonly DataTableColumn[];
  rows: readonly T[];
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

export function DataTable<T>(props: DataTableProps<T>) {
  const theme = useTheme();
  const draftSelection = signal<DataTableSelection | null>(props.defaultSelection ?? null);
  const selection = () => props.selection === undefined ? draftSelection() : props.selection;
  return (
    <BaseDataTable<T>
      ref={(table) => props.tableRef?.(table)}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={props.style ?? { flex: 1 }}
      columns={[...props.columns]}
      data={props.rows as T[]}
      dataStart={props.dataStart}
      rowCount={props.rowCount}
      onVisibleRowsChange={props.onVisibleRowsChange ? ({ range }) => props.onVisibleRowsChange?.(range) : undefined}
      styles={dataTableStyles()}
      headerHeight={theme.metrics.row.medium}
      rowHeight={props.rowHeight ?? theme.metrics.row.medium}
      empty={props.empty}
      loading={props.loading}
      loadingView={<Skeleton shape="row" count={5} />}
      rowSelectable
      selection={selection()}
      sort={props.sortKey ? { key: props.sortKey, direction: props.sortDirection } : null}
      onSelectionChange={({ selection: next }) => {
        if (props.selection === undefined) draftSelection.set(next);
        props.onSelectionChange?.(next);
      }}
      onDoublePress={({ target }) => {
        if (target.row != null) props.onActivate?.(target.row);
      }}
      onRowActivate={({ row }) => props.onActivate?.(row)}
      onSortChange={({ sort }) => props.onSortChange?.(sort?.key ?? "", sort?.direction ?? null)}
    />
  );
}

export interface TreeProps {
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

export function Tree(props: TreeProps) {
  const draftExpanded = signal<string[]>([...(props.defaultExpandedKeys ?? [])]);
  const draftSelected = signal<string | null>(props.defaultSelectedKey ?? null);
  const expanded = () => props.expandedKeys ?? draftExpanded();
  const selected = () => props.selectedKey ?? draftSelected();
  return (
    <BaseTree
      testID={props.testID}
      items={[...props.items]}
      expanded={[...expanded()]}
      selected={selected()}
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

export interface ListProps<T> {
  items: readonly T[];
  getItemKey?: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => JSX.Element;
  loading?: boolean;
  empty?: JSX.Element;
  estimatedItemSize?: number;
  testID?: string;
  style?: import("nsh").ViewStyle;
}

export function List<T>(props: ListProps<T>) {
  return (
    <BaseList
      each={props.items}
      keyExtractor={props.getItemKey}
      estimatedItemSize={props.estimatedItemSize}
      testID={props.testID}
      style={props.style}
      empty={props.loading ? <Skeleton shape="row" count={3} /> : props.empty}
    >
      {(item, index) => props.renderItem(item(), index())}
    </BaseList>
  );
}

export interface EmptyStateProps {
  icon?: JSX.Element;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  loading?: boolean;
  testID?: string;
}

export function EmptyState(props: EmptyStateProps) {
  return (
    <View testID={props.testID} style={{ minHeight: 120, alignItems: "center", justifyContent: "center", gap: 6, padding: 16 }}>
      {props.icon}
      <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{props.loading ? "Loading…" : props.title}</Text>
      {props.description ? <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{props.description}</Text> : null}
      {props.actionLabel ? (
        <View role="button" accessibilityLabel={props.actionLabel} onPress={() => props.onAction?.()} style={{ height: 32, paddingHorizontal: 12, justifyContent: "center", borderRadius: 6, borderWidth: 1, borderColor: token("border") }}>
          <Text style={{ fontSize: 13, color: token("foreground") }}>{props.actionLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface SkeletonProps {
  shape?: "text" | "row" | "circle" | "rect";
  count?: number;
  animated?: boolean;
  size?: number;
  testID?: string;
}

export function Skeleton(props: SkeletonProps) {
  const count = props.count ?? 1;
  const size = props.size ?? (props.shape === "text" ? 12 : props.shape === "circle" ? 32 : 40);
  return (
    <View testID={props.testID} style={{ gap: 6 }}>
      {Array.from({ length: count }).map((_, index) => (
        <View
          accessibilityElementsHidden
          style={props.shape === "circle"
            ? { width: size, height: size, borderRadius: size / 2, backgroundColor: token("muted") }
            : props.shape === "text"
              ? { width: 160, height: size, borderRadius: 4, backgroundColor: token("muted") }
              : { width: "100%" as any, height: size, borderRadius: 4, backgroundColor: token("muted") }}
        />
      ))}
    </View>
  );
}

export interface SplitViewProps {
  visibility?: ColumnVisibility;
  defaultVisibility?: ColumnVisibility;
  onVisibilityChange?: (visibility: ColumnVisibility) => void;
  sidebar?: JSX.Element;
  content?: JSX.Element;
  detail?: JSX.Element;
  testID?: string;
  style?: import("nsh").ViewStyle;
}

export function SplitView(props: SplitViewProps) {
  const draft = signal<ColumnVisibility>(props.defaultVisibility ?? "automatic");
  const visibility = () => props.visibility ?? draft();
  return (
    <BaseSplitView
      testID={props.testID}
      style={props.style}
      columnVisibility={visibility()}
      sidebar={props.sidebar}
      content={props.content}
      detail={props.detail}
      onColumnVisibilityChange={({ columnVisibility }) => {
        if (props.visibility === undefined) draft.set(columnVisibility);
        props.onVisibilityChange?.(columnVisibility);
      }}
    />
  );
}

export interface ResizablePanelProps {
  size?: number;
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
  fixed?: boolean;
  visible?: boolean;
  onSizeChange?: (size: number) => void;
  children?: JSX.Element;
}

export function ResizablePanel(props: ResizablePanelProps) {
  const draft = signal(props.defaultSize ?? 50);
  const size = () => props.size ?? draft();
  return (
    <BaseResizablePanel
      size={size()}
      minSize={props.minSize}
      maxSize={props.maxSize}
      fixed={props.fixed}
      visible={props.visible}
      onResize={({ size: next }) => {
        if (props.size === undefined) draft.set(next);
        props.onSizeChange?.(next);
      }}
    >
      {props.children}
    </BaseResizablePanel>
  );
}

export interface ResizablePanelGroupProps {
  direction?: "horizontal" | "vertical";
  layout?: readonly number[];
  persistKey?: string;
  disabled?: boolean;
  onLayoutChange?: (layout: readonly number[]) => void;
  children?: JSX.Element;
  testID?: string;
  style?: import("nsh").ViewStyle;
}

export function ResizablePanelGroup(props: ResizablePanelGroupProps) {
  return (
    <BaseResizablePanelGroup
      axis={props.direction ?? "horizontal"}
      disabled={props.disabled}
      testID={props.testID}
      style={props.style}
      onResize={({ sizes }) => props.onLayoutChange?.(sizes)}
    >
      {props.children}
    </BaseResizablePanelGroup>
  );
}

export type ToastTone = "neutral" | "success" | "warning" | "danger";

export interface ToastRecord {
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

export interface ToastProps {
  tone?: ToastTone;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  testID?: string;
}

export function Toast(props: ToastProps) {
  const background = () => props.tone === "danger" ? token("destructive")
    : props.tone === "success" ? token("primary")
      : props.tone === "warning" ? token("accent")
        : token("popover");
  const text = () => props.tone === "danger" ? token("destructive-foreground")
    : props.tone === "success" ? token("primary-foreground") : token("foreground");
  return (
    <View
      testID={props.testID}
      role="alert"
      accessibilityLabel={[props.title, props.description].filter(Boolean).join(". ")}
      style={{
        minWidth: 280,
        maxWidth: 420,
        padding: 12,
        gap: 4,
        borderRadius: token("radius") as number,
        borderWidth: 1,
        borderColor: token("border"),
        backgroundColor: background(),
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "600", color: text() }}>{props.title}</Text>
      {props.description ? <Text style={{ fontSize: 12, color: text() }}>{props.description}</Text> : null}
      {props.actionLabel ? (
        <BaseButton accessibilityLabel={props.actionLabel} onPress={() => props.onAction?.()} style={{ height: 28, alignSelf: "flex-end", justifyContent: "center", paddingHorizontal: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: text() }}>{props.actionLabel}</Text>
        </BaseButton>
      ) : null}
    </View>
  );
}

export interface ToastStackProps {
  items: readonly ToastRecord[];
  maxVisible?: number;
  position?: "topLeft" | "topRight" | "bottomLeft" | "bottomRight";
  onDismiss?: (id: string) => void;
  onAction?: (id: string) => void;
  onPauseChange?: (paused: boolean) => void;
  testID?: string;
}

export function ToastStack(props: ToastStackProps) {
  return (
    <BaseToastStack
      placement={props.position ?? "bottomRight"}
      testID={props.testID}
      style={{ position: "absolute", right: 16, bottom: 16, width: 320 }}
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
