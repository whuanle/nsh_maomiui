import { useComponentStyles } from "../ui/design/component-styles";
import { useTemplate } from "../ui/design/templates";
import { tw, type TailwindProps } from "../ui/design/tailwind";
import { platform, safeAreaInsets, signal, split, Text, token, View, type JSX, type ViewStyle } from "nsh";
import { TitleBar } from "nsh/base";
import { currentWindow, Window, type ResizeEdge, type WindowControl, type WindowProps } from "nsh/desktop";
import { useI18n } from "../ui/design/i18n";
import { WindowContent } from "./window-content";
import { useWindowClose } from "./window-context";
import { useLayoutWidth } from "../ui/layout/layout";
import { typography, useTheme } from "../ui/design/theme";
import { componentPalette, type ComponentColor } from "../ui/design/variants";
import { EmbeddedViewport, supportsNativeWindow as supportsWindowChrome } from "../platform/window-info";

interface TitleContent extends TailwindProps {
  titleBarVariant?: "plain" | "filled" | "accent";
  titleBarAccent?: ComponentColor;
  controlClass?: string;
  titleClass?: string;
  subtitleClass?: string;
  title: string;
  subtitle?: string;
  logo?: JSX.Element;
  menu?: JSX.Element;
  actions?: JSX.Element;
  titleBarHeight?: number;
  /** Let a hidden native frame provide its own buttons and resize handles. */
  systemControls?: boolean;
}

function barHeight(props: TitleContent) {
  return Math.max(props.subtitle ? 52 : 32, props.titleBarHeight ?? (props.subtitle ? 60 : 42));
}

export interface WindowTitleBarProps extends TitleContent {
  testID?: string;
  /** Disable the desktop hit regions when embedded in an existing page. */
  embedded?: boolean;
  movable?: boolean;
  minimizable?: boolean;
  maximizable?: boolean;
  closable?: boolean;
  backgroundColor?: string;
}

function CaptionButton(props: { control: WindowControl; restore?: boolean; testID?: string; class?: string;
  icon?: (hovered: () => boolean) => JSX.Element }) {
  const i18n = useI18n();
  const close = props.control === "close";
  const hovered = signal(false);
  // AppKit's native maximize button enters full screen. Use window zoom for
  // maximize/restore and leave every other action (including close) to the host.
  const zoomWindow = platform.os === "macos" && props.control === "maximize" ? currentWindow() : null;
  return (
    <View
      class={tw(props)}
      desktop={{ windowDrag: false, windowControl: zoomWindow ? undefined : props.control }}
      onPress={zoomWindow ? () => zoomWindow.setMode(props.restore ? "normal" : "maximized") : undefined}
      focusable={false}
      role="button"
      accessibilityLabel={i18n.t(props.restore ? "window.restore" : "window." + props.control)}
      testID={props.testID}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
      style={{ width: 44, alignSelf: "stretch", alignItems: "center", justifyContent: "center" }}
      hoverStyle={props.icon ? undefined : { backgroundColor: close ? token("destructive") : token("accent") }}
    >
      {props.icon ? props.icon(hovered) : <>
        <If when={close}>
          <Text accessibilityElementsHidden style={{
            color: token(hovered() ? "destructive-foreground" : "foreground"), fontSize: 21,
          }}>×</Text>
        </If>
        <If when={props.control === "minimize"}>
          <View style={{ width: 11, height: 1, backgroundColor: token("foreground") }} />
        </If>
        <If when={props.control === "maximize"}>
          <View style={{ width: 12, height: 12, justifyContent: "flex-end" }}>
            <If when={props.restore}>
              <View style={{ position: "absolute", top: 0, right: 0, width: 9, height: 9,
                borderTopWidth: 1, borderRightWidth: 1, borderColor: token("foreground") }} />
            </If>
            <View style={{ width: props.restore ? 9 : 11, height: props.restore ? 9 : 11,
              borderWidth: 1, borderColor: token("foreground"), borderRadius: 1 }} />
          </View>
        </If>
      </>}
    </View>
  );
}

export function WindowTitleBar(source: WindowTitleBarProps) {
  const props = useComponentStyles("WindowTitleBar", source, "controlClass", "titleClass", "subtitleClass");
  const theme = useTheme();
  const palette = () => componentPalette(props.titleBarAccent ?? "primary", theme.appearance === "highContrast");
  const embedded = props.embedded || !!EmbeddedViewport();
  const desktop = supportsWindowChrome && !embedded && !props.systemControls;
  const layout = useLayoutWidth();
  const tight = () => desktop && layout.width() < 420;
  const padding = () => tight() ? 8 : 14;
  const win = desktop ? currentWindow() : null;
  const mac = platform.os === "macos";
  const id = () => props.testID ?? "window-titlebar";
  const template = useTemplate("WindowControls");
  const button = (control: WindowControl, icon?: (hovered: () => boolean) => JSX.Element) => (
    <If when={control === "minimize" ? props.minimizable !== false : control === "maximize"
      ? props.maximizable !== false && win?.state()?.mode !== "fullScreen" : props.closable !== false}>
      <CaptionButton class={props.controlClass} control={control} testID={id() + "-" + control}
        icon={icon} restore={control === "maximize" && win?.state()?.mode === "maximized"} />
    </If>
  );
  const standard = () => (
    <View style={{ flexDirection: mac ? "row-reverse" : "row", alignSelf: "stretch" }}>
      {button("minimize")}{button("maximize")}{button("close")}
    </View>
  );
  const buttons = () => <>{template() ? template()!({ button }, standard) : standard()}</>;
  const row = () => (
    <View
      testID={id()} class={tw(props)}
      onLayout={layout.onLayout}
      desktop={{ windowDrag: desktop && props.movable !== false }}
      style={{
        height: barHeight(props),
        flexGrow: props.systemControls ? 1 : 0, flexShrink: 0, flexDirection: "row", alignItems: "center", gap: tight() ? 2 : 10,
        paddingLeft: desktop && mac ? 0 : padding(), paddingRight: desktop && !mac ? 0 : padding(),
        borderBottomWidth: props.titleBarVariant === "accent" ? 2 : 1,
        borderColor: props.titleBarVariant === "accent" ? palette().ink : token("border"),
        backgroundColor: props.backgroundColor ?? (props.titleBarVariant === "filled" ? palette().fill : "transparent"),
      }}
    >
      <If when={desktop && mac}>{buttons()}</If>
      {props.logo}
      <View testID={id() + "-drag"} style={{ flex: 1, minWidth: 0, gap: 2, opacity: win?.state()?.focused === false ? 0.72 : 1 }}>
        <Text class={tw(props.titleClass)} style={{ ...typography.subtitle, numberOfLines: 1, fontWeight: "700", color: token("foreground") }}>{props.title}</Text>
        <If when={!!props.subtitle}>
          <Text class={tw(props.subtitleClass)} style={{ ...typography.caption, numberOfLines: 1, color: token("muted-foreground") }}>{props.subtitle}</Text>
        </If>
      </View>
      {props.menu}
      {props.actions}
      <If when={desktop && !mac}>{buttons()}</If>
    </View>
  );
  if (supportsWindowChrome && props.systemControls && !embedded) {
    return <TitleBar>{row()}</TitleBar>;
  }
  return row();
}

const resizeZones: Record<ResizeEdge, ViewStyle> = {
  top: { top: 0, left: 10, right: 10, height: 5 },
  bottom: { bottom: 0, left: 10, right: 10, height: 5 },
  left: { left: 0, top: 10, bottom: 10, width: 5 },
  right: { right: 0, top: 10, bottom: 10, width: 5 },
  topLeft: { top: 0, left: 0, width: 10, height: 10 },
  topRight: { top: 0, right: 0, width: 10, height: 10 },
  bottomLeft: { bottom: 0, left: 0, width: 10, height: 10 },
  bottomRight: { bottom: 0, right: 0, width: 10, height: 10 },
};

export interface CustomWindowProps extends Omit<WindowProps, "title" | "frame" | "titleBar" | "kind">, TitleContent {
  /** Veto an ordinary close request before the window manager checks its descendants. */
  beforeClose?: () => boolean | Promise<boolean>;
  /** Set to false to supply the complete frameless surface, including drag handles. */
  chrome?: boolean;
  titleBarClass?: string;
  tintClass?: string;
  kind?: "normal" | "panel" | "dialog";
  borderWidth?: number;
  borderColor?: string;
  cornerRadius?: number;
  /** Opacity of the color layer only. Children keep their own opacity. */
  tintOpacity?: number;
  tintColor?: string;
  titleBarColor?: string;
}

function showsControl(props: CustomWindowProps, key: "minimizable" | "maximizable") {
  return props[key] ?? (!props.kind || props.kind === "normal");
}

function WindowSurface(props: CustomWindowProps) {
  const theme = useTheme();
  const insets = safeAreaInsets();
  const win = supportsWindowChrome ? currentWindow() : null;
  const normal = () => !!win && !props.systemControls && (win.state()?.mode ?? "normal") === "normal";
  const opacity = () => {
    if (!win || theme.appearance === "highContrast") return 1;
    if ((!props.transparent || props.systemControls) && (!props.backdrop || props.backdrop === "none")) return 1;
    return Math.max(0, Math.min(1, props.tintOpacity ?? 0.72));
  };
  return (
    <View testID={props.id + (win ? "-frame" : "-fallback")} class={tw(props)} style={{
      flex: 1, overflow: normal() ? "hidden" : "visible",
      paddingTop: insets().top, paddingBottom: insets().bottom,
      paddingLeft: insets().left, paddingRight: insets().right,
      borderWidth: normal() ? Math.max(0, props.borderWidth ?? 1) : 0,
      borderColor: theme.appearance === "highContrast" ? token("border") : props.borderColor ?? token("border"),
      borderRadius: normal() ? Math.max(0, props.cornerRadius ?? 8) : 0,
    }}>
      <View testID={props.id + "-tint"} class={tw(props.tintClass)} style={{
        pointerEvents: "none",
        position: "absolute", top: 0, bottom: 0, left: 0, right: 0,
        backgroundColor: theme.appearance === "highContrast" ? token("card") : props.tintColor ?? token("card"),
        opacity: opacity(),
      }} />
      <WindowTitleBar
        titleBarVariant={props.titleBarVariant} titleBarAccent={props.titleBarAccent} controlClass={props.controlClass}
        class={props.titleBarClass} titleClass={props.titleClass} subtitleClass={props.subtitleClass}
        systemControls={props.systemControls}
        backgroundColor={theme.appearance === "highContrast" ? token("card") : props.titleBarColor}
        testID={props.id + "-titlebar"} title={props.title} subtitle={props.subtitle} logo={props.logo}
        menu={props.menu} actions={props.actions} titleBarHeight={props.titleBarHeight}
        movable={props.movable} closable={props.closable}
        minimizable={showsControl(props, "minimizable")}
        maximizable={props.resizable !== false && showsControl(props, "maximizable")}
      />
      {props.children}
      <If when={normal() && props.resizable !== false}>
        {(Object.keys(resizeZones) as ResizeEdge[]).map(edge => (
          <View desktop={{ windowResize: edge }} testID={props.id + "-resize-" + edge}
            style={{ position: "absolute", ...resizeZones[edge] }} />
        ))}
      </If>
    </View>
  );
}

export function CustomWindow(source: CustomWindowProps) {
  const props = useComponentStyles("CustomWindow", source,
    "titleBarClass", "tintClass", "controlClass", "titleClass", "subtitleClass");
  const theme = useTheme();
  const events = useWindowClose(props);
  const [, native] = split(props, ["beforeClose"] as const);
  // NSH omits AppKit's miniaturizable style on borderless windows.
  // Keep the native frame with a hidden title bar when minimize is available.
  const hiddenTitleBar = () => supportsWindowChrome && (props.systemControls ||
    (platform.os === "macos" && props.chrome !== false && showsControl(props, "minimizable")));
  return (
    <Window
      {...native}
      {...events}
      frame={supportsWindowChrome && !hiddenTitleBar() ? "none" : "default"}
      titleBar={hiddenTitleBar()
        ? { style: "hidden", height: barHeight(props), controls: props.systemControls ? "system" : "app" }
        : { style: "default" }}
      transparent={supportsWindowChrome && !props.systemControls && !!props.transparent}
      backdrop={supportsWindowChrome && theme.appearance !== "highContrast" ? props.backdrop ?? "none" : "none"}
    >
      <WindowContent id={props.id} parent={props.parent} kind={props.kind}
        main={props.id === "main" && !props.parent} top={props.chrome === false ? 12 : barHeight(props) + 12}>
        {props.chrome === false ? props.children : <WindowSurface {...props} />}
      </WindowContent>
    </Window>
  );
}
