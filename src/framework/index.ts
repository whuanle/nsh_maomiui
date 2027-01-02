// Preview API. Keep this list explicit so implementation helpers stay private.
// Platform and experimental controls use subpaths. Specialized controls ship separately.
export type { TailwindProps } from "./ui/design/tailwind";
export { isDebugMode, configureDevTools, devToolsOptions, type DevToolsOptions } from "./shell/devtools";
export { MotionView, motionTokens, useLayoutMotion } from "./ui/design/motion";
export type { MotionPreset, MotionViewProps } from "./ui/design/motion";
export { captureContext, createContext, useContext, type ContextSnapshot } from "./foundation/scope";
export type { Context } from "nsh";
export { useWindowContext, type WindowContextValue } from "./shell/window-context";
export {
  composeComponentStyles, defineStyledComponent, useComponentStyles, useStyleTrace, withComponentStyles, type ComponentStyles,
} from "./ui/design/component-styles";
export {
  familyMembers, familyStyles, isStyleTarget, registerStyleComponent, styleFamilies, stylePart, styleParts, styleTargets,
  type BuiltinStyleTarget, type StyleFamily, type StylePart, type StylePartKind, type StyleTarget,
} from "./ui/design/style-parts";
export {
  componentStyles, defaultStyle, findStyle, registerStyle, resolveStyle, styleChain, validStyleReference,
  type ComponentStyle, type StyleContextValues, type StyleRadii, type StyleReference,
} from "./ui/design/style-registry";
export { createPresetTheme, type ThemePreset } from "./ui/design/theme-presets";
export type { ComponentTemplates } from "./ui/design/templates";
export { OverlayProvider, useDialog, type ConfirmOptions } from "./ui/composites/overlay-manager";
export {
  createTaskCenter, useTaskCenter, type BackgroundTask, type TaskCenter, type TaskCenterOptions,
  type TaskContext, type TaskOutcome, type TaskStatus,
} from "./runtime/async-tasks";
export {
  AsyncBoundary, ErrorBoundary, TaskCenterView, useErrorHandler, type AsyncBoundaryProps,
  type ErrorBoundaryProps, type TaskCenterViewProps,
} from "./ui/async-boundary";
export {
  ActionSheet, BottomSheet, PullToRefresh, type ActionSheetItem, type ActionSheetProps,
  type BottomSheetProps, type PullToRefreshProps, type RefreshController,
} from "./shell/mobile";
export { useAccessibility, auditAccessibility, type AccessibilityNode, type AccessibilityIssue } from "./ui/accessibility";
export {
  createSemanticReader, gridCellID, parseGridCellID, type GridCellIdentity, type SemanticReference, type SemanticTarget,
} from "./ui/grid-semantics";
export {
  createDiagnostics, DiagnosticsProvider, useDiagnostics, type Diagnostics, type DiagnosticEvent,
  type DiagnosticsOptions, type DiagnosticsProviderProps,
} from "./shell/diagnostics";
export {
  CommandScope, defineCommand, useCommands, type CommandScopeProps, type CommandDefinition,
  type CommandAction, type CommandRegistry,
} from "./commands";
export {
  FocusScope, KeyboardAvoidingView, useFocusScope, useFocusItem, useKeyboard, type FocusItemOptions,
  type FocusScopeProps, type FocusManager, type KeyboardAvoidingViewProps,
} from "./ui/controls/focus";
export { createUndoManager, useUndoManager, UndoProvider, type UndoManager, type UndoAction } from "./shell/undo";
export {
  useAppLifecycle, useWindowLifecycle, usePageLifecycle, type AppLifecycle,
  type WindowLifecycle, type PageLifecycle, type AppPhase,
} from "./shell/lifecycle";
export { usePageActive } from "./foundation/page-active";
export {
  createApplication, defineModule, createServiceToken, useService, useServiceScope, useApplication,
  ApplicationProvider, ServiceProvider, type ApplicationModule, type ApplicationOptions, type ApplicationRuntime,
  type ServiceScope, type ServiceToken, type ServiceLifetime, type ServiceRegistration, type ModuleMenu,
} from "./shell/application-modules";
export {
  createPersistentState, usePersistentState, type PersistentState, type PersistenceOptions, type StateStorage,
} from "./shell/persistence";
export { useRouterHost, useRouterPersistence, type RouterHostOptions } from "./router-host";
export { createAppLink, parseAppLink, useAppLinks, type AppLink, type AppLinkOptions } from "./app-links";
export { nestRoutes, type RouterSnapshot, type RouteLayout, type RouteCacheOptions } from "./router";
export {
  AdaptiveLayout, AspectRatio, Center, Container, Grid, GridItem, HStack, MasterDetail, SafeArea,
  Scaffold, Stack, UniformGrid, VStack, Wrap,
} from "./ui/layout/adaptive";
export type {
  AdaptiveLayoutProps, GridProps, GridItemProps, LayoutProps, MasterDetailProps, ScaffoldProps, StackProps,
} from "./ui/layout/adaptive";
export type { ComponentColor, FieldVariant } from "./ui/design/variants";
export {
  ThemeContext, ThemeProvider, createThemeEnvironment, dataTableStyles, typography, useTheme,
} from "./ui/design/theme";
export type {
  DesignKit, KitScope, TransitionDefaults, DensityMetrics, ThemeAppearance, ThemeDensity, ThemeEnvironment, ThemeMotion, ThemeSettings, ThemeTokens,
} from "./ui/design/theme";
export {
  ContextBridge, EnvironmentProvider, PlatformContext, PlatformProvider, createPlatformEnvironment, usePlatform,
} from "./ui/design/context";
export type { AppEnvironment, PlatformEnvironment, PlatformOS } from "./ui/design/context";
export { FeedbackProvider, Message, Notify, useFeedback } from "./ui/composites/feedback";
export type {
  FeedbackApi, FeedbackEvent, FeedbackLevel, MessageOptions, NotifyOptions, NotifyPlacement,
} from "./ui/composites/feedback";
export { I18nContext, I18nProvider, createI18n, formatCalendarDate, parseLocalePack, useI18n, type LocalePack } from "./ui/design/i18n";
export type { I18n, I18nOptions, I18nResourceLoader, I18nResourceSnapshot, MessageKey } from "./ui/design/i18n";

export { Avatar, Badge, Icon, Separator, Spacer, Text, View } from "./ui/controls/primitives";
export type {
  AvatarProps, BadgeProps, BadgeTone, IconProps, SeparatorProps, SpacerProps,
  TextPropsWithChildren, ViewPropsWithChildren,
} from "./ui/controls/primitives";
export {
  Button, Checkbox, Combobox, NumberInput, Radio, RadioGroup, Select, Switch, TextArea, TextField,
} from "./ui/controls/controls";
export type {
  ButtonColor, ButtonProps, ButtonVariant, CommandButtonProps, CheckboxProps, ChoiceVariant, ComboboxProps, ControlSize, NumberInputProps, RadioGroupProps,
  RadioOption, RadioProps, SelectOption, SelectProps, SwitchProps, TextAreaProps, TextFieldProps,
} from "./ui/controls/controls";
export { OtpInput, Progress, Slider, Toggle, ToggleGroup } from "./ui/controls/inputs";
export type {
  OtpInputProps, ProgressProps, SliderProps, ToggleGroupProps, ToggleOption, ToggleProps,
} from "./ui/controls/inputs";
export { Calendar, DatePicker, TimeField } from "./ui/controls/dates";
export type { CalendarProps, CalendarValue, DatePickerProps, TimeFieldProps } from "./ui/controls/dates";
export { createForm } from "./ui/forms/validation";
export type {
  FieldOptions, FormFailure, FormInstance, FormOptions, FormRule, FormValues, ValidateTrigger, ValidationProps, ValidationResult,
} from "./ui/forms/validation";
export { Form, FormField } from "./ui/forms/forms";
export { FileUpload } from "./shell/file-upload";
export { compressImage, type ImageCompressionOptions } from "./platform/images/image-compression";
export { getFileKind, type FileKind, type FileIconRenderer, type FilePreviewMode } from "./ui/composites/file-visual";
export type { FileUploadProps, FileUploadContext, FileUploadItem, FileUploadListType } from "./shell/file-upload";
export type { FormFieldBinding, FormFieldProps, FormProps, FormState } from "./ui/forms/forms";
export { FilterBar, Inspector, SearchBox } from "./ui/composites/filters";
export type { FilterBarProps, InspectorProps, SearchBoxProps } from "./ui/composites/filters";

export {
  Accordion, ContextMenu, DataTable, Dialog, EmptyState, List, Menu, Pagination, Popover, Sheet,
  Skeleton, Table, Tabs, Toast, ToastStack, Toolbar, Tooltip, Tree, createToastStore,
} from "./ui/composites/composites";
export type {
  AccordionOption, AccordionProps, ContextMenuProps, DataTableProps, DialogCloseReason, DialogProps,
  EmptyStateProps, ListProps, MenuItemOption, MenuProps, OverlayCloseReason, PaginationProps,
  PopoverProps, SheetProps, SkeletonProps, TabOption, TableColumn, TableProps, TableRowValue,
  TabsProps, ToastProps, ToastRecord, ToastStackProps, ToastTone, ToolbarItem, ToolbarProps,
  TooltipProps, TreeProps,
} from "./ui/composites/composites";
export { availableHeight, availableWidth, screenSize, useWindowInfo, windowSize, type WindowInfo } from "./platform/window-info";
export { ResizablePanel, ResizablePanelGroup, SplitView, useLayoutWidth } from "./ui/layout/layout";
export type { ResizablePanelGroupProps, ResizablePanelProps, SplitViewProps } from "./ui/layout/layout";
export { BottomNavigation } from "./ui/layout/bottom-navigation";
export { createRouter, RouterContext, RouterView, useRouter } from "./router";
export type { Navigation, RouteLocation, RoutePages, Router, RouterOptions, RouteTarget, RouterViewProps } from "./router";
export type { BottomNavigationIcon, BottomNavigationItem, BottomNavigationProps } from "./ui/layout/bottom-navigation";
export { Collapsible, HoverCard, Link, Overlay } from "./ui/controls/interaction";
export type { CollapsibleProps, HoverCardProps, LinkProps, OverlayProps } from "./ui/controls/interaction";
export { Command } from "./ui/controls/command";
export type { CommandEntry, CommandItem, CommandProps, CommandRef } from "./ui/controls/command";
export { AvatarGroup, Image, Scroll, Svg } from "./ui/controls/media";
export type { AvatarGroupProps, ImageProps, ImageStatus, ScrollEvent, ScrollProps, ScrollRef, SvgProps } from "./ui/controls/media";
export {
  createDataSource, createLocalDataSource, useDataSource, type DataSource, type DataSourceOptions,
  type DataPage, type RowKey, type DataRequest, type DataSort, type LocalDataOptions,
} from "./runtime/data-source";
export { DataGrid, type DataGridProps, type DataGridRef, type GridEdit } from "./shell/data-grid";
export {
  DragDropProvider, Draggable, DropZone, useDragDrop, moveItem,
  type DragData, type DragOperation, type DragDropProviderProps, type DraggableProps, type DropZoneProps,
} from "./shell/drag-drop";
