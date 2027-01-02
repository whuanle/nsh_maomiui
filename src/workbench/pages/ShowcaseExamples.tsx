import { DesktopStudio } from "../../../cases/desktop-studio";
import { DesktopPalette } from "../../../cases/desktop-palette";
import * as componentExamples from "../../../cases/gallery/index";
import { ChatStudio } from "../../../cases/chat-studio";
import { ExperimentalGallery } from "../../../cases/experimental-gallery";
import { NativeGallery } from "../../../cases/native-gallery";
import { FloatingStudio } from "../../../cases/floating-studio";
import { ShaderGallery } from "../../../cases/shader-gallery";
import { PlotExplorer } from "../../../cases/plot-explorer";
import { PlotMarks } from "../../../cases/plot-marks";
import { WebViewStudio } from "../../../cases/webview-studio";
import { BrowserExample } from "../../../cases/browser";
import { ThemeStudio } from "../../../apps/theme-studio/theme-studio";
import { GlassStudio } from "../../../cases/glass-studio";
import { cleanup, signal, View, type JSX } from "nsh";
import { Button, Text, ThemeProvider, useI18n, useTheme } from "maomi-ui";
import { GlassFrame } from "maomi-ui-designs/glass";
import { paper } from "maomi-ui-designs/paper";
import { ButtonExample, FileUploadExample, FormExample, BottomNavigationExample,
  NavigationExample, EnvironmentExample, exampleCopy } from "./ControlExamples";
import { DialogGallery } from "../../../cases/dialog-gallery";
import { EditorStudio } from "../../../cases/editor-studio";
import { TerminalStudio } from "../../../cases/terminal-studio";
import { PlotStudio } from "../../../cases/plot-studio";
import { InputControlsExample, DateControlsExample } from "../../../cases/controls-input";
import { CommandExample, InteractionControlsExample, MediaControlsExample, SvgExample } from "../../../cases/controls-interaction";
import { VideoStudio } from "../../../cases/video-studio";
import { EditingExample, ExperimentalExample, PlatformExample, PlotExample } from "../../../cases/adapter-views";
import { DataSurfacesCase } from "../../../cases/data-surfaces";
import { OverlayWindowCase } from "../../../cases/overlay-window";
import { RouterExample } from "../../../cases/router";
import { MotionExample } from "../../../cases/motion";
import { GlassExample } from "../../../cases/glass";
import { KitsExample } from "../../../cases/kits";
import { WidgetsExample } from "../../../cases/widgets";
import { AdaptiveExample, GridExample, ActionsExample, TouchExample, TasksExample } from "./FrameworkExamples";
import type { ShowcaseGroup } from "./showcaseCatalog";
import { gallerySources } from "./gallerySources";

// Construct just the selected view. Fixed-height hosts give the nested virtual list,
// table and split panels a finite viewport inside the playground's outer Scroll.
type ExampleProps = {
  selectedComponent?: string;
  openOrders?: () => void;
  onGuard?: (guard?: () => Promise<boolean>) => void;
  footer?: (name: string, snippet?: () => string) => JSX.Element;
};

const examples = {
  ...componentExamples,
  desktopStudio: DesktopStudio,
  desktopPalette: DesktopPalette,
  chatStudio: () => <View style={{ height: 650 }}><ChatStudio /></View>,
  lab: ExperimentalGallery,
  native: NativeGallery,
  floating: () => <FloatingStudio />,
  shader: ShaderGallery,
  marks: PlotMarks,
  explorer: PlotExplorer,
  browser: () => <View style={{ height: 625 }}><WebViewStudio /></View>,
  browserShell: () => <View style={{ height: 480 }}><BrowserExample /></View>,
  themeStudio: () => <ThemeStudio />,
  dialogDemo: DialogGallery,
  editorStudio: (props: ExampleProps) => {
    cleanup(() => props.onGuard?.());
    return <View style={{ height: 590 }}><EditorStudio onGuard={props.onGuard} /></View>;
  },
  terminalStudio: () => <View style={{ height: 552 }}><TerminalStudio /></View>,
  plotStudio: PlotStudio,
  adaptive: AdaptiveExample,
  grid: GridExample,
  actions: ActionsExample,
  touch: TouchExample,
  tasks: TasksExample,
  buttons: ButtonExample,
  form: FormExample,
  files: FileUploadExample,
  input: InputControlsExample,
  dates: DateControlsExample,
  navigation: NavigationExample,
  bottom: BottomNavigationExample,
  router: RouterExample,
  motion: MotionExample,
  glass: GlassExample,
  glassStudio: GlassStudio,
  widgets: WidgetsExample,
  kits: KitsExample,
  interaction: InteractionControlsExample,
  commands: CommandExample,
  overlays: () => <View style={{ height: 380 }}><OverlayWindowCase /></View>,
  media: MediaControlsExample,
  svg: SvgExample,
  video: VideoStudio,
  layout: () => <View style={{ height: 548 }}><DataSurfacesCase initialMode="framework" /></View>,
  orders: (props: { openOrders?: () => void }) => {
    const copy = exampleCopy();
    return (
      <View style={{ alignItems: "flex-start" }}>
        <Button testID="playground-open-orders" label={copy("前往订单页", "Open Orders")} disabled={!props.openOrders} onPress={props.openOrders} />
      </View>
    );
  },
  environment: EnvironmentExample,
  editing: EditingExample,
  plot: PlotExample,
  platform: PlatformExample,
  experimental: ExperimentalExample,
} satisfies Record<Exclude<ShowcaseGroup["id"], "basics">, (props: ExampleProps) => JSX.Element>;

const framed = new Set(["editorStudio", "plotStudio", "marks", "explorer", "video", "terminalStudio", "chatStudio",
  "browser", "desktopStudio", "layout", "grid", "floating"]);
const ink = { name: "paper", components: paper.components };

function ProfessionalFrame(props: { id: string; children?: JSX.Element }) {
  const theme = useTheme();
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const active = () => theme.hasKit("liquid-glass");
  const choice = signal<"glass" | "solid" | "paper">(props.id === "editorStudio" ? "paper" :
    (props.id === "layout" || props.id === "grid") ? "solid" : "glass");
  const mode = () => active() ? choice() : "glass";
  // Changes below only update rules and the shared toolbar. Never swap out a
  // running session, a dirty document or a native media child to change style.
  return <GlassFrame testID="gallery-frame" active={active()} toolbar={
    <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
      <Text style={{ color: theme.tokens.text, fontWeight: "600", marginRight: 5 }}>{t("内容样式", "Content")}</Text>
      <Button testID="frame-glass" size="small" appearance="secondary" selected={mode() === "glass"}
        label={t("跟随应用", "Inherit")} onPress={() => choice.set("glass")} />
      <Button testID="frame-solid" size="small" appearance="secondary" selected={mode() === "solid"}
        label={t("实色", "Solid")} onPress={() => choice.set("solid")} />
      <Button testID="frame-paper" size="small" appearance="secondary" selected={mode() === "paper"}
        label={t("纸墨", "Paper")} onPress={() => choice.set("paper")} />
    </View>}>
    <ThemeProvider inheritKits={mode() !== "paper"} excludeKits={mode() === "solid" ? ["liquid-glass"] : []}
      kits={mode() === "paper" ? [ink] : []}>{props.children}</ThemeProvider>
  </GlassFrame>;
}

export function ShowcaseExamples(props: ExampleProps & { group: ShowcaseGroup; children?: JSX.Element }) {
  return () => {
    const id = props.group.id;
    if (id === "basics") return props.children;
    const Example = examples[id];
    const preview = framed.has(id) ? <ProfessionalFrame id={id}>
      <Example openOrders={props.openOrders} onGuard={props.onGuard} footer={props.footer} />
    </ProfessionalFrame> : <Example openOrders={props.openOrders} selectedComponent={props.selectedComponent}
      onGuard={props.onGuard} footer={props.footer} />;
    // Multi-example views place their own links immediately after each demo.
    if (Object.keys(gallerySources[id].sections).some(Boolean)) return preview;
    return <>{preview}{props.footer?.("")}</>;
  };
}
