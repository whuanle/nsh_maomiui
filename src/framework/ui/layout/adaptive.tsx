import { View, safeArea, type JSX, type ViewStyle } from "nsh";
import { useComponentStyles } from "../design/component-styles";
import { tw, type TailwindProps } from "../design/tailwind";
import { useLayoutWidth } from "./layout";

export interface LayoutProps extends TailwindProps {
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

type Tracks = string | readonly (string | number)[];
export interface GridProps extends LayoutProps {
  columns: Tracks;
  rows?: Tracks;
  gap?: number;
  autoFlow?: ViewStyle["gridAutoFlow"];
}

function tracks(value?: Tracks) {
  if (!value || typeof value === "string") return value;
  return value.map(track => typeof track === "number" ? track + "px" : track).join(" ");
}

export function Grid(source: GridProps) {
  const props = useComponentStyles("Grid", source);
  return <View testID={props.testID} class={tw(props)} style={{
    display: "grid", gridTemplateColumns: tracks(props.columns), gridTemplateRows: tracks(props.rows),
    gridAutoFlow: props.autoFlow, gap: props.gap, ...props.style,
  }}>{props.children}</View>;
}

export interface GridItemProps extends LayoutProps {
  column?: number;
  columnSpan?: number;
  row?: number;
  rowSpan?: number;
}

function position(start?: number, span?: number) {
  if (span === undefined) return start;
  if (!Number.isInteger(span) || span < 1) throw new RangeError("A grid span must be a positive integer");
  return start === undefined ? "span " + span : start + " / span " + span;
}

export function GridItem(source: GridItemProps) {
  const props = useComponentStyles("GridItem", source);
  return <View testID={props.testID} class={tw(props)} style={{
    gridColumn: position(props.column, props.columnSpan), gridRow: position(props.row, props.rowSpan), ...props.style,
  }}>{props.children}</View>;
}

export interface StackProps extends LayoutProps {
  gap?: number;
  align?: ViewStyle["alignItems"];
  justify?: ViewStyle["justifyContent"];
  direction?: ViewStyle["flexDirection"];
  wrap?: boolean;
}

function stack(name: "Stack" | "HStack" | "VStack" | "Wrap" | "Center", source: StackProps) {
  const props = useComponentStyles(name, source);
  const center = name === "Center" ? "center" : undefined;
  return <View testID={props.testID} class={tw(props)} style={{
    flexDirection: props.direction ?? (name === "HStack" || name === "Wrap" ? "row" : "column"),
    flexWrap: props.wrap || name === "Wrap" ? "wrap" : "nowrap",
    gap: props.gap, alignItems: props.align ?? center, justifyContent: props.justify ?? center, ...props.style,
  }}>{props.children}</View>;
}

export function Stack(props: StackProps) { return stack("Stack", props); }
export function HStack(props: StackProps) { return stack("HStack", props); }
export function VStack(props: StackProps) { return stack("VStack", props); }
export function Wrap(props: StackProps) { return stack("Wrap", props); }
export function Center(props: StackProps) { return stack("Center", props); }

export function SafeArea(source: LayoutProps & { edges?: readonly ("top" | "left" | "right" | "bottom")[] }) {
  const props = useComponentStyles("SafeArea", source);
  const inset = (edge: "top" | "left" | "right" | "bottom") =>
    !props.edges || props.edges.includes(edge) ? safeArea()[edge] : 0;
  return <View testID={props.testID} class={tw(props)} style={{
    paddingTop: inset("top"), paddingBottom: inset("bottom"), paddingLeft: inset("left"),
    paddingRight: inset("right"), ...props.style,
  }}>{props.children}</View>;
}

export function AspectRatio(source: LayoutProps & { ratio: number }) {
  const props = useComponentStyles("AspectRatio", source);
  return <View testID={props.testID} class={tw(props)} style={{ aspectRatio: props.ratio, ...props.style }}>{props.children}</View>;
}

export function Container(source: LayoutProps & { maxWidth?: number }) {
  const props = useComponentStyles("Container", source);
  return <View testID={props.testID} class={tw(props)}
    style={{ width: "100%", maxWidth: props.maxWidth ?? 1120, alignSelf: "center", ...props.style }}>{props.children}</View>;
}

export function UniformGrid(source: LayoutProps & { columns: number; gap?: number }) {
  const props = useComponentStyles("UniformGrid", source);
  return <View testID={props.testID} class={tw(props)} style={{
    display: "grid", gridTemplateColumns: "repeat(" + props.columns + ", 1fr)", gap: props.gap, ...props.style,
  }}>{props.children}</View>;
}

export interface AdaptiveLayoutProps extends LayoutProps {
  compact: JSX.Element;
  breakpoint?: number;
}

export function AdaptiveLayout(source: AdaptiveLayoutProps) {
  const props = useComponentStyles("AdaptiveLayout", source);
  const layout = useLayoutWidth();
  return <View testID={props.testID} class={tw(props)} style={props.style} onLayout={layout.onLayout}>
    <If when={layout.width() < (props.breakpoint ?? 680)} else={props.children}>{props.compact}</If>
  </View>;
}

export interface MasterDetailProps extends Omit<LayoutProps, "children"> {
  master: JSX.Element;
  detail: JSX.Element;
  showDetail: boolean;
  breakpoint?: number;
  masterWidth?: number;
  masterClass?: string;
  detailClass?: string;
  gap?: number;
}

/** Keep both panels mounted across resizes and selection changes. */
export function MasterDetail(source: MasterDetailProps) {
  const props = useComponentStyles("MasterDetail", source, "masterClass", "detailClass");
  const layout = useLayoutWidth();
  const compact = () => layout.width() < (props.breakpoint ?? 680);
  return <View testID={props.testID} onLayout={layout.onLayout} class={tw(props)}
    style={{ flexDirection: "row", flexGrow: 1, flexShrink: 1, gap: props.gap, ...props.style }}>
    <View class={tw(props.masterClass)} style={{
      display: compact() && props.showDetail ? "none" : "flex",
      width: compact() ? "100%" : props.masterWidth ?? 280,
    }}>{props.master}</View>
    <View class={tw(props.detailClass)} style={{
      display: compact() && !props.showDetail ? "none" : "flex", minWidth: 0, flex: 1,
    }}>{props.detail}</View>
  </View>;
}

export interface ScaffoldProps extends LayoutProps {
  header?: JSX.Element;
  footer?: JSX.Element;
  sidebar?: JSX.Element;
  bottomBar?: JSX.Element;
  contentClass?: string;
  breakpoint?: number;
}

export function Scaffold(source: ScaffoldProps) {
  const props = useComponentStyles("Scaffold", source, "contentClass");
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < (props.breakpoint ?? 680);
  return <View class={tw(props)} testID={props.testID} onLayout={layout.onLayout} style={{ flex: 1, ...props.style }}>
    {props.header}
    <View style={{ flex: 1, minHeight: 0, flexDirection: "row" }}>
      <If when={!narrow()}>{props.sidebar}</If>
      <View class={tw(props.contentClass)} style={{ flex: 1, minWidth: 0 }}>{props.children}</View>
    </View>
    <If when={narrow()}>{props.bottomBar}</If>
    {props.footer}
  </View>;
}
