import * as css from "./Tools.css.ts";
import { Text, token, View, type JSX } from "nsh";
import { Button, Toggle } from "nsh/base";
import { Svg, Tooltip, type CommandAction } from "maomi-ui";
import { EditorToolbar, type EditorToolbarItem, type EditorToolbarLayout } from "maomi-ui-editor";

const paths = {
  settings: "M3 6h4m4 0h10M3 18h10m4 0h4M3 12h12m4 0h2M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-2 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2",
  toggleComment: "M10 4 3 20M21 4l-7 16",
  duplicateLinesDown: "M4 4h16M4 9h10M4 14h7m6-1v8m-4-4 4 4 4-4",
  undo: "M9 4 3 10l6 6M3 10h11a6 6 0 0 1 6 6v3",
  redo: "M15 4l6 6-6 6m6-6H10a6 6 0 0 0-6 6v3",
  heading: "M5 5v14M19 5v14M5 12h14",
  bold: "M6 3.5h7a4.25 4.25 0 1 1 0 8.5H6V3.5Zm0 8.5h8a4.25 4.25 0 1 1 0 8.5H6V12Z",
  italic: "M10 4h9M5 20h9M14.5 4l-5 16",
  strike: "M17 6c-.5-2-2.5-3-5-3-5 0-7.5 4.5-3 7m6 4c5.5 3 2 7-3 7-3 0-5-1-6-3M3 12h18",
  list: "M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1",
  numbered: "M10 7h11M10 17h11M3 5l2-1v6m-2 0h4m-4 6c0-3 5-3 4 0l-4 4h4",
  link: "M10 13.8a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 10.2a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2",
  image: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 5 5 4-4 4 4M16 8a1.25 1.25 0 1 1-2.5 0A1.25 1.25 0 0 1 16 8Z",
  table: "M3 4h18v16H3zM3 10h18M3 15h18M9 4v16M15 4v16",
  find: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  indent: "M3 5h18M3 19h18M11 10h10M11 14h10M3 9l3 3-3 3",
  outdent: "M3 5h18M3 19h18M11 10h10M11 14h10M6 9l-3 3 3 3",
  numbers: "M9 3 6 21M18 3l-3 18M3 9h18M2 15h18",
  whitespace: "M13 21V4H9a5 5 0 1 0 0 10h4M11 4h9m-3 0v17",
  wrap: "M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 18h4",
  split: "M3 4h18v16H3zM12 4v16",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  note: "M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6m7-3 4 4-11 11-5 1 1-5L18 2Zm-2 2 4 4",
  markdown: "M2 5h20v14H2zM5 15V9l3 3 3-3v6m6-6v6m-2-2 2 2 2-2",
  html: "M3 4h18v16H3zM3 9h18M6 6.5h.2M9 6.5h.2M7 13h10M7 16h7",
  diff: "M5 3h5v5H5zM14 16h5v5h-5zM7.5 8v7q0 3 3 3H14M16.5 16V9q0-3-3-3H10",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  file: "M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h5",
  open: "M2 17V5h7l2 3h9v3M2 19l3-8h17l-3 8z",
  new: "M12 4v16M4 12h16",
  save: "M4 3h12l5 5v12H3V3zM8 3v6h8V3M8 20v-6h8v6",
  moon: "M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  rail: "M3 4h18v16H3zM9 4v16",
  close: "M6 6l12 12M18 6 6 18",
  up: "M5 15l7-7 7 7",
  down: "M5 9l7 7 7-7",
  copy: "M8 8h12v13H8zM4 16H3V3h13v1",
  more: "M4 12h.5m7.25 0h.5m7.25 0h.5",
};

export type Glyph = keyof typeof paths;

export function SymbolIcon(props: { name: Glyph; size?: number; color?: string }) {
  const weight = () => props.name === "bold" || props.name === "more" ? 3 : 1.8;
  return <Svg alt="" fadeDuration={0} style={{ ...css.svg, width: props.size ?? 17, height: props.size ?? 17 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="' + paths[props.name]
      + '" fill="none" stroke="' + (props.color ?? token("foreground")) + '" stroke-width="' + weight()
      + '" stroke-linecap="round" stroke-linejoin="round"/></svg>'} />;
}

export function Divider() {
  return <View style={css.background()} />;
}

export function Tool(props: {
  icon: Glyph; label: string; text?: boolean; pressed?: boolean; disabled?: boolean; action: () => void; testID?: string;
}) {
  const color = () => token(props.pressed ? "primary" : "foreground");
  const style = () => ({ ...css.toolButton, paddingHorizontal: props.text ? 9 : 6, backgroundColor: props.pressed ? token("accent") : "transparent", opacity: props.disabled ? 0.36 : 1 } as const);
  const content = () => <>
    <SymbolIcon name={props.icon} color={color()} />
    <If when={props.text}><Text style={{ ...css.label, color: color() }}>{props.label}</Text></If>
  </>;
  const id = () => props.testID ?? "studio-" + props.icon;
  const ring = "focus-visible:outline-2! focus-visible:outline-ring!";
  if (props.pressed !== undefined) {
    return <Toggle testID={id()} accessibilityLabel={props.label} accessibilityState={{ pressed: props.pressed }}
      class={ring} tooltip={<Tooltip label={props.label} />} style={style()} hoverStyle={css.toggleHover()}
      pressed={props.pressed} disabled={props.disabled} onChange={() => props.action()}>{content()}</Toggle>;
  }
  return <Button testID={id()} accessibilityLabel={props.label} class={ring} tooltip={<Tooltip label={props.label} />}
    style={style()} hoverStyle={css.toggleHover()} disabled={props.disabled}
    onPress={() => props.action()}>{content()}</Button>;
}

export interface ToolbarLayout {
  value(): EditorToolbarLayout;
  configure(defaults: readonly CommandAction[], extra: readonly CommandAction[]): void;
}

export function timeStamp() {
  const now = new Date();
  return [now.getHours(), now.getMinutes()].map(n => String(n).padStart(2, "0")).join(":");
}

// Only IDs are shared between documents. Each page always executes its own commands.
export function StudioToolbar(props: {
  label: string; items: readonly EditorToolbarItem[]; extra: readonly CommandAction[];
  layout?: ToolbarLayout; disabled: boolean; end: JSX.Element;
}) {
  const defaults = props.items.filter((item): item is CommandAction => typeof item !== "string");
  return <EditorToolbar testID="studio-tools" accessibilityLabel={props.label}
    items={props.items} extraItems={props.extra} layout={props.layout?.value()}
    renderItem={(action, fallback) => action.id in paths
      ? <Tool icon={action.id as Glyph} label={action.label()} text={props.layout?.value().showLabels}
          pressed={action.definition.checked?.()} disabled={!action.enabled()} action={() => void action.execute()} />
      : fallback()}
    end={<>
      <View style={css.fill} />
      {props.end}
      <If when={!!props.layout}>
        <Tool icon="settings" testID="toolbar-configure" label="自定义工具栏" disabled={props.disabled}
          action={() => props.layout?.configure(defaults, props.extra)} />
      </If>
    </>} />;
}
