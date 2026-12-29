// Headless entry. Import concrete modules so no UI or native event owner is created.
export { createRuntime } from "./runtime/application";
export type { Runtime, RuntimeOptions, RuntimeModule, ModuleContext, ModuleMenu } from "./runtime/application";
export { createServiceScope, createServiceToken } from "./runtime/services";
export type { ServiceLifetime, ServiceRegistration, ServiceScope, ServiceToken } from "./runtime/services";
export { createRouter, nestRoutes } from "./runtime/router";
export { createWindowRegistry, UnsupportedWindowError, type WindowRegistryOptions, type WindowPolicy, type ManagedWindow,
  type ManagedWindowInfo, type WindowSession, type WindowResult } from "./runtime/windows";
export type { Navigation, RouteLocation, Router, RouterOptions, RouterSnapshot, RouteTarget } from "./runtime/router";
export { createAppLink, parseAppLink, type AppLink } from "./foundation/app-links";
export { createI18n, parseLocalePack, type LocalePack, type I18n, type I18nOptions } from "./foundation/i18n";
export { defineCommand, type CommandDefinition, type CommandAction } from "./runtime/commands";
export { createTaskCenter, type TaskCenter, type TaskCenterOptions, type TaskContext,
  type BackgroundTask, type TaskOutcome, type TaskStatus } from "./runtime/async-tasks";
export { createPersistentState, type StateStorage, type PersistentState, type PersistenceOptions } from "./runtime/persistence";
export { createUndoManager, type UndoManager, type UndoAction } from "./runtime/undo";
export { createDiagnostics, type Diagnostics, type DiagnosticsOptions, type DiagnosticEvent } from "./runtime/diagnostics";
export { createDataSource, createLocalDataSource, type DataSource, type DataSourceOptions,
  type DataPage, type RowKey, type DataRequest, type DataSort, type LocalDataOptions } from "./runtime/data-source";
