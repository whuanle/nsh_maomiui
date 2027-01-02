// One registry for the offline source browser and isolated compile checks.
import { componentPages } from "../src/workbench/pages/showcaseCatalog.ts";
const pages = "src/workbench/pages/";
const controls = pages + "ControlExamples.tsx";
const framework = pages + "FrameworkExamples.tsx";
const adapters = "cases/adapter-views.tsx";
const interaction = "cases/controls-interaction.tsx";
export const examples = {
  basics: [pages + "BasicsExample.tsx", "BasicsExample"],
  ...Object.fromEntries(componentPages.map(([name]) => [name, ["cases/gallery/" + name + ".tsx", name + "Example"]])),
  desktopStudio: ["cases/desktop-studio.tsx", "DesktopStudio"],
  desktopPalette: ["cases/desktop-palette.tsx", "DesktopPalette"],
  chatStudio: ["examples/ai-assistant/Studio.tsx", "Studio", 650],
  lab: ["cases/experimental-gallery.tsx", "ExperimentalGallery"],
  native: ["cases/native-gallery.tsx", "NativeGallery"],
  floating: ["cases/floating-studio.tsx", "FloatingStudio"],
  shader: ["cases/shader-gallery.tsx", "ShaderGallery"],
  explorer: ["cases/plot-explorer.tsx", "PlotExplorer"],
  marks: ["cases/plot-marks.tsx", "PlotMarks"],
  browser: ["cases/webview-studio.tsx", "WebViewStudio", 625],
  themeStudio: ["apps/theme-studio/theme-studio.tsx", "ThemeStudio"],
  dialogDemo: ["cases/dialog-gallery.tsx", "DialogGallery"],
  editorStudio: ["cases/editor-studio.tsx", "EditorStudio", 590],
  plotStudio: ["cases/plot-studio.tsx", "PlotStudio"],
  terminalStudio: ["cases/terminal-studio.tsx", "TerminalStudio", 552],
  buttons: [controls, "ButtonExample"], form: [controls, "FormExample"], files: [controls, "FileUploadExample"],
  input: ["cases/controls-input.tsx", "InputControlsExample"], dates: ["cases/controls-input.tsx", "DateControlsExample"],
  navigation: [controls, "NavigationExample"], bottom: [controls, "BottomNavigationExample"],
  environment: [controls, "EnvironmentExample"],
  kits: ["cases/kits.tsx", "KitsExample"], widgets: ["cases/widgets.tsx", "WidgetsExample"],
  glass: ["cases/glass.tsx", "GlassExample"], glassStudio: ["cases/glass-studio.tsx", "GlassStudio"],
  motion: ["cases/motion.tsx", "MotionExample"], router: ["cases/router.tsx", "RouterExample"],
  interaction: [interaction, "InteractionControlsExample"], commands: [interaction, "CommandExample"],
  media: [interaction, "MediaControlsExample"], svg: [interaction, "SvgExample"],
  overlays: ["cases/overlay-window.tsx", "OverlayWindowCase", 380],
  video: ["cases/video-studio.tsx", "VideoStudio"], layout: ["cases/data-surfaces.tsx", "DataSurfacesCase", 548],
  orders: [pages + "Orders.tsx", "OrdersPage", 680],
  editing: [adapters, "EditingExample"], plot: [adapters, "PlotExample"],
  platform: [adapters, "PlatformExample"], experimental: [adapters, "ExperimentalExample"],
  adaptive: [framework, "AdaptiveExample"], grid: [framework, "GridExample"],
  actions: [framework, "ActionsExample"], touch: [framework, "TouchExample"], tasks: [framework, "TasksExample"],
  browserShell: ["cases/browser.tsx", "BrowserExample", 480],
};

export function launcher(id, { name = examples[id][1], props = "" } = {}) {
  const [path, , height] = examples[id];
  const imports = [
    'import { mount, Scroll, View } from "nsh";',
    'import { WindowAdapter, WindowManagerProvider } from "maomi-ui/platform";',
    'import { ' + name + (id === "glassStudio" ? ", GlassWorkspace" : "") + ' } from "./' + path.replace(/\.tsx$/, "") + '";',
  ];
  let instance = "<" + name + props + " />";
  if (id === "layout") instance = '<DataSurfacesCase initialMode="framework" />';
  if (id === "orders") {
    imports.push('import { demoOrders } from "./src/workbench/application/demoOrders";',
      'import { createMemoryOrdersRepository, createOrdersStore } from "./src/workbench/stores/ordersStore";');
    instance = "<OrdersPage store={createOrdersStore(createMemoryOrdersRepository(demoOrders))} />";
  }
  if (["basics", "orders", "buttons", "navigation", "environment", "form"].includes(id)) {
    imports.push('import { ApplicationI18nProvider } from "./src/workbench/application/ApplicationI18n";');
    instance = '<ApplicationI18nProvider locale="zh-CN">' + instance + '</ApplicationI18nProvider>';
  }
  if (height) instance = '<View style={{ height: ' + height + ' }}>' + instance + '</View>';
  const glass = id === "glassStudio";
  return imports.join("\n") + "\n\n" + [
    'mount(() => ' + (glass ? "<GlassWorkspace>" : "") + '<WindowManagerProvider>',
    '  <WindowAdapter id="main" title="' + name + '" defaultSize={{ width: 980, height: 780 }}>',
    '    <Scroll style={{ flex: 1 }} contentStyle={{ padding: 18 }}>',
    '      ' + instance,
    '    </Scroll>',
    '  </WindowAdapter>',
    '</WindowManagerProvider>' + (glass ? "</GlassWorkspace>" : "") + ');',
  ].join("\n") + "\n";
}
