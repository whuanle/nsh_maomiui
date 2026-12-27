// Preview API. Keep this list explicit so implementation helpers stay private.
// Platform and experimental controls use subpaths. Specialized controls ship separately.
export type { TailwindProps } from "./tailwind";
export { MotionView, motionTokens, useLayoutMotion } from "./motion";
export type { MotionPreset, MotionViewProps } from "./motion";
export { captureContext, createContext, useContext, type ContextSnapshot } from "./scope";
export type { Context } from "nsh";
export { useWindowContext, type WindowContextValue } from "./window-context";
export {
  defineStyledComponent, useComponentStyles, useStyleTrace, withComponentStyles, type ComponentStyles,
} from "./component-styles";
export { createPresetTheme, type ThemePreset } from "./theme-presets";
export type { ComponentTemplates } from "./templates";
export { OverlayProvider, useDialog, type ConfirmOptions } from "./overlay-manager";
export {
  createTaskCenter, useTaskCenter, type BackgroundTask, type TaskCenter, type TaskCenterOptions,
  type TaskContext, type TaskOutcome, type TaskStatus,
} from "./async-tasks";
export {
  AsyncBoundary, ErrorBoundary, TaskCenterView, useErrorHandler, type AsyncBoundaryProps,
  type ErrorBoundaryProps, type TaskCenterViewProps,
} from "./async-boundary";
export {
  ActionSheet, BottomSheet, PullToRefresh, type ActionSheetItem, type ActionSheetProps,
  type BottomSheetProps, type PullToRefreshProps, type RefreshController,
} from "./mobile";
export { useAccessibility, auditAccessibility, type AccessibilityNode, type AccessibilityIssue } from "./accessibility";
export {
  createDiagnostics, DiagnosticsProvider, useDiagnostics, type Diagnostics, type DiagnosticEvent,
  type DiagnosticsOptions, type DiagnosticsProviderProps,
} from "./diagnostics";
export {
  CommandScope, defineCommand, useCommands, type CommandScopeProps, type CommandDefinition,
  type CommandAction, type CommandRegistry,
} from "./commands";
export {
  FocusScope, KeyboardAvoidingView, useFocusScope, useFocusItem, useKeyboard, type FocusItemOptions,
  type FocusScopeProps, type FocusManager, type KeyboardAvoidingViewProps,
} from "./focus";
export { createUndoManager, useUndoManager, UndoProvider, type UndoManager, type UndoAction } from "./undo";
export {
  useAppLifecycle, useWindowLifecycle, usePageLifecycle, type AppLifecycle,
  type WindowLifecycle, type PageLifecycle, type AppPhase,
} from "./lifecycle";
export { usePageActive } from "./page-active";
export {
  createApplication, defineModule, createServiceToken, useService, useServiceScope, useApplication,
  ApplicationProvider, ServiceProvider, type ApplicationModule, type ApplicationOptions, type ApplicationRuntime,
  type ServiceScope, type ServiceToken, type ServiceLifetime, type ServiceRegistration, type ModuleMenu,
} from "./application-modules";
export {
  createPersistentState, usePersistentState, type PersistentState, type PersistenceOptions, type StateStorage,
} from "./persistence";
export { useRouterHost, useRouterPersistence, type RouterHostOptions } from "./router-host";
export { createAppLink, parseAppLink, useAppLinks, type AppLink, type AppLinkOptions } from "./app-links";
export { nestRoutes, type RouterSnapshot, type RouteLayout, type RouteCacheOptions } from "./router";
export {
  AdaptiveLayout, AspectRatio, Center, Container, Grid, GridItem, HStack, MasterDetail, SafeArea,
  Scaffold, Stack, UniformGrid, VStack, Wrap,
} from "./adaptive";
export type {
  AdaptiveLayoutProps, GridProps, GridItemProps, LayoutProps, MasterDetailProps, ScaffoldProps, StackProps,
} from "./adaptive";
export type { ComponentColor, FieldVariant } from "./variants";
export {
  ThemeContext, ThemeProvider, createThemeEnvironment, dataTableStyles, typography, useTheme,
} from "./theme";
export type {
  DensityMetrics, ThemeAppearance, ThemeDensity, ThemeEnvironment, ThemeMotion, ThemeSettings, ThemeTokens,
} from "./theme";
export {
  ContextBridge, EnvironmentProvider, PlatformContext, PlatformProvider, createPlatformEnvironment, usePlatform,
} from "./context";
export type { AppEnvironment, PlatformEnvironment, PlatformOS } from "./context";
export { FeedbackProvider, Message, Notify, useFeedback } from "./feedback";
export type {
  FeedbackApi, FeedbackEvent, FeedbackLevel, MessageOptions, NotifyOptions, NotifyPlacement,
} from "./feedback";
export { I18nContext, I18nProvider, createI18n, formatCalendarDate, useI18n } from "./i18n";
export type { I18n, I18nOptions, I18nResourceLoader, I18nResourceSnapshot, MessageKey } from "./i18n";

export { Avatar, Badge, Icon, Separator, Spacer, Text, View } from "./primitives";
export type {
  AvatarProps, BadgeProps, BadgeTone, IconProps, SeparatorProps, SpacerProps,
  TextPropsWithChildren, ViewPropsWithChildren,
} from "./primitives";
export {
  Button, Checkbox, Combobox, NumberInput, Radio, RadioGroup, Select, Switch, TextArea, TextField,
} from "./controls";
export type {
  ButtonColor, ButtonProps, ButtonVariant, CommandButtonProps, CheckboxProps, ChoiceVariant, ComboboxProps, ControlSize, NumberInputProps, RadioGroupProps,
  RadioOption, RadioProps, SelectOption, SelectProps, SwitchProps, TextAreaProps, TextFieldProps,
} from "./controls";
export { OtpInput, Progress, Slider, Toggle, ToggleGroup } from "./inputs";
export type {
  OtpInputProps, ProgressProps, SliderProps, ToggleGroupProps, ToggleOption, ToggleProps,
} from "./inputs";
export { Calendar, DatePicker, TimeField } from "./dates";
export type { CalendarProps, CalendarValue, DatePickerProps, TimeFieldProps } from "./dates";
export { createForm } from "./validation";
export type {
  FieldOptions, FormFailure, FormInstance, FormOptions, FormRule, FormValues, ValidateTrigger, ValidationProps, ValidationResult,
} from "./validation";
export { Form, FormField } from "./forms";
export { FileUpload } from "./file-upload";
export { compressImage, type ImageCompressionOptions } from "./image-compression";
export { getFileKind, type FileKind, type FileIconRenderer, type FilePreviewMode } from "./file-visual";
export type { FileUploadProps, FileUploadContext, FileUploadItem, FileUploadListType } from "./file-upload";
export type { FormFieldBinding, FormFieldProps, FormProps, FormState } from "./forms";
export { FilterBar, Inspector, SearchBox } from "./filters";
export type { FilterBarProps, InspectorProps, SearchBoxProps } from "./filters";

export {
  Accordion, ContextMenu, DataTable, Dialog, EmptyState, List, Menu, Pagination, Popover, Sheet,
  Skeleton, Table, Tabs, Toast, ToastStack, Toolbar, Tooltip, Tree, createToastStore,
} from "./composites";
export type {
  AccordionOption, AccordionProps, ContextMenuProps, DataTableProps, DialogCloseReason, DialogProps,
  EmptyStateProps, ListProps, MenuItemOption, MenuProps, OverlayCloseReason, PaginationProps,
  PopoverProps, SheetProps, SkeletonProps, TabOption, TableColumn, TableProps, TableRowValue,
  TabsProps, ToastProps, ToastRecord, ToastStackProps, ToastTone, ToolbarItem, ToolbarProps,
  TooltipProps, TreeProps,
} from "./composites";
export { availableHeight, availableWidth, screenSize, useWindowInfo, windowSize, type WindowInfo } from "./window-info";
export { ResizablePanel, ResizablePanelGroup, SplitView, useLayoutWidth } from "./layout";
export type { ResizablePanelGroupProps, ResizablePanelProps, SplitViewProps } from "./layout";
export { BottomNavigation } from "./bottom-navigation";
export { createRouter, RouterContext, RouterView, useRouter } from "./router";
export type { Navigation, RouteLocation, RoutePages, Router, RouterOptions, RouteTarget, RouterViewProps } from "./router";
export type { BottomNavigationIcon, BottomNavigationItem, BottomNavigationProps } from "./bottom-navigation";
export { Collapsible, HoverCard, Link, Overlay } from "./interaction";
export type { CollapsibleProps, HoverCardProps, LinkProps, OverlayProps } from "./interaction";
export { Command } from "./command";
export type { CommandEntry, CommandItem, CommandProps, CommandRef } from "./command";
export { AvatarGroup, Image, Scroll, Svg } from "./media";
export type { AvatarGroupProps, ImageProps, ImageStatus, ScrollEvent, ScrollProps, ScrollRef, SvgProps } from "./media";
export {
  createDataSource, createLocalDataSource, useDataSource, type DataSource, type DataSourceOptions,
  type DataPage, type RowKey, type DataRequest, type DataSort, type LocalDataOptions,
} from "./data-source";
export { DataGrid, type DataGridProps, type DataGridRef, type GridEdit } from "./data-grid";
export {
  DragDropProvider, Draggable, DropZone, useDragDrop, moveItem,
  type DragData, type DragOperation, type DragDropProviderProps, type DraggableProps, type DropZoneProps,
} from "./drag-drop";
