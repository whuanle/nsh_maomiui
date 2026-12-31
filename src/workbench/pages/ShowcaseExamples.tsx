import { DesktopStudio } from "../../../cases/desktop-studio";
import { ChatStudio } from "../../../cases/chat-studio";
import { ExperimentalGallery } from "../../../cases/experimental-gallery";
import { NativeGallery } from "../../../cases/native-gallery";
import { FloatingStudio } from "../../../cases/floating-studio";
import { ShaderGallery } from "../../../cases/shader-gallery";
import { PlotMarks } from "../../../cases/plot-marks";
import { WebViewStudio } from "../../../cases/webview-studio";
import { ThemeStudio } from "../../../cases/theme-studio";
import { GlassStudio } from "../../../cases/glass-studio";
import { cleanup, View, type JSX } from "nsh";
import { Button } from "maomi-ui";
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

// Construct just the selected view. Fixed-height hosts give the nested virtual list,
// table and split panels a finite viewport inside the playground's outer Scroll.
type ExampleProps = { openOrders?: () => void; onGuard?: (guard?: () => Promise<boolean>) => void };

const examples = {
  desktopStudio: DesktopStudio,
  chatStudio: () => <View style={{ height: 650 }}><ChatStudio /></View>,
  lab: ExperimentalGallery,
  native: NativeGallery,
  floating: () => <FloatingStudio />,
  shader: ShaderGallery,
  marks: PlotMarks,
  browser: () => <View style={{ height: 625 }}><WebViewStudio /></View>,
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

export function ShowcaseExamples(props: ExampleProps & { group: ShowcaseGroup; children?: JSX.Element }) {
  return () => {
    const id = props.group.id;
    if (id === "basics") return props.children;
    const Example = examples[id];
    return <Example openOrders={props.openOrders} onGuard={props.onGuard} />;
  };
}
