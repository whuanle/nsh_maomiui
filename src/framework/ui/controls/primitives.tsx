import { useComponentStyles } from "../design/component-styles";
import { tw, type TailwindProps } from "../design/tailwind";
import type { JSX, TextProps, ViewProps, ViewStyle } from "nsh";
import { computed, split, Text as NSHText, token, View as NSHView } from "nsh";
import { typography, useTheme } from "../design/theme";
import { componentPalette, type ComponentColor, type ControlSize } from "../design/variants";
import { Avatar as BaseAvatar, type AvatarStatus } from "nsh/base";

export interface ViewPropsWithChildren extends Omit<ViewProps, "children"> {
  children?: JSX.Element;
}

export function View(source: ViewPropsWithChildren) {
  const props = useComponentStyles("View", source);
  const [content, native] = split(props, ["children"] as const);
  return <NSHView {...native}>{content.children}</NSHView>;
}

export interface TextPropsWithChildren extends Omit<TextProps, "children"> {
  variant?: keyof typeof typography;
  color?: ComponentColor;
  children?: JSX.Element | string | number;
}

export function Text(source: TextPropsWithChildren) {
  const props = useComponentStyles("Text", source);
  const theme = useTheme();
  const [options, native] = split(props, ["variant", "color", "class", "children"] as const);
  // Send defaults as classes so caller utilities can refine the typography, with style still last.
  const classes = () => {
    if (!options.variant && !options.color) return options.class;
    const font = options.variant && typography[options.variant];
    const ink = options.color && componentPalette(options.color, theme.appearance === "highContrast").ink;
    return [
      font && `text-[${font.fontSize}px] leading-[${font.lineHeight}px]`,
      ink && `text-[${ink}]`, options.class,
    ].filter(Boolean).join(" ");
  };
  return <NSHText {...native} class={classes()}>{options.children}</NSHText>;
}

export interface IconProps extends TailwindProps {
  glyph: string;
  size?: number;
  color?: string;
  tone?: ComponentColor;
  rotation?: number;
  accessibilityLabel?: string;
  testID?: string;
}

export function Icon(source: IconProps) {
  const props = useComponentStyles("Icon", source);
  const theme = useTheme();
  return (
    <NSHText
      testID={props.testID} class={tw(props)}
      accessibilityElementsHidden={!props.accessibilityLabel}
      accessibilityLabel={props.accessibilityLabel}
      style={{ fontSize: props.size ?? 16, lineHeight: props.size ?? 16,
        transform: props.rotation ? [{ rotate: `${props.rotation}deg` }] : undefined,
        color: props.color ?? componentPalette(props.tone ?? "default", theme.appearance === "highContrast").ink }}
    >
      {props.glyph}
    </NSHText>
  );
}

export interface SpacerProps extends TailwindProps {
  size?: number;
  axis?: "horizontal" | "vertical";
  testID?: string;
}

export function Spacer(source: SpacerProps) {
  const props = useComponentStyles("Spacer", source);
  return (
    <NSHView
      testID={props.testID} class={tw(props)}
      accessibilityElementsHidden
      style={props.size === undefined ? { flex: 1, alignSelf: "stretch" } : {
        width: props.axis === "vertical" ? undefined : props.size,
        height: props.axis === "horizontal" ? undefined : props.size,
      }}
    />
  );
}

export interface SeparatorProps extends TailwindProps {
  orientation?: "horizontal" | "vertical";
  variant?: "solid" | "dashed" | "dotted";
  lineClass?: string;
  color?: ComponentColor;
  thickness?: number;
  testID?: string;
  style?: ViewStyle;
}

export function Separator(source: SeparatorProps) {
  const props = useComponentStyles("Separator", source, "lineClass");
  const theme = useTheme();
  const horizontal = () => props.orientation === "horizontal";
  const patterned = () => props.variant === "dashed" || props.variant === "dotted";
  const ink = () => props.color ? componentPalette(props.color, theme.appearance === "highContrast").ink : token("border");
  const line = (): ViewStyle => {
    const thickness = props.thickness ?? 1;
    const size = horizontal() ? { height: thickness } : { width: thickness };
    return patterned() ? { ...size, overflow: "hidden" } : { ...size, backgroundColor: ink() };
  };
  return (
    <NSHView
      testID={props.testID} class={tw(props, !patterned() ? tw(props.lineClass) : undefined)}
      accessibilityElementsHidden
      style={[{ alignSelf: "stretch", ...line() }, props.style]}
    >
      {/* Native dashed borders need equal widths. Clip the other three sides of the rectangle. */}
      {patterned() ? (
        <NSHView class={tw(props.lineClass)} style={{ position: "absolute", left: 0, top: 0, borderWidth: props.thickness ?? 1,
          borderStyle: props.variant, borderColor: ink(),
          ...(horizontal() ? { width: "100%", height: "400%" } : { width: "400%", height: "100%" }) }} />
      ) : null}
    </NSHView>
  );
}

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface BadgeProps extends TailwindProps {
  labelClass?: string;
  dotClass?: string;
  label?: string;
  count?: number;
  max?: number;
  showZero?: boolean;
  color?: ComponentColor;
  size?: ControlSize;
  variant?: "solid" | "outlined" | "dashed" | "filled" | "dot";
  tone?: BadgeTone;
  outline?: boolean;
  testID?: string;
}

export function Badge(source: BadgeProps) {
  const props = useComponentStyles("Badge", source, "labelClass", "dotClass");
  const theme = useTheme();
  const height = () => ({ small: 16, medium: 20, large: 26 })[props.size ?? "medium"];
  const palette = computed(() => {
    const tone = { neutral: "default", accent: "primary", success: "green", warning: "gold", danger: "danger" } as const;
    const colors = componentPalette(props.color ?? tone[props.tone ?? "neutral"], theme.appearance === "highContrast");
    if (!props.color && !props.variant) {
      const ink = props.tone === "success" ? token("chart-2") : props.tone === "warning" ? token("chart-4") : colors.ink;
      return { ...colors, ink, softInk: ink, fill: token("muted") };
    }
    return colors;
  });
  const variant = () => props.variant ?? (props.outline || theme.appearance === "highContrast" ? "outlined" : "filled");
  const outlined = () => variant() === "outlined" || variant() === "dashed";
  const dot = () => variant() === "dot";
  const count = () => Number.isFinite(props.count) ? Math.max(0, Math.floor(props.count!)) : 0;
  const text = (full: boolean) => {
    if (props.count === undefined) return props.label;
    const max = Number.isFinite(props.max) ? Math.max(0, Math.floor(props.max!)) : 99;
    const value = !full && count() > max ? max + "+" : String(count());
    return props.label ? props.label + " " + value : value;
  };
  return () => props.count !== undefined && !count() && !props.showZero ? null : (
    <NSHView
      testID={props.testID} class={tw(props)}
      accessibilityLabel={text(true)}
      style={{
        flexDirection: "row", alignItems: "center", gap: 5, minHeight: height(),
        paddingHorizontal: dot() ? 0 : height() / 2 - 2,
        borderRadius: height() / 2,
        borderWidth: outlined() ? 1 : 0,
        borderStyle: variant() === "dashed" ? "dashed" : "solid",
        borderColor: outlined() ? palette().ink : undefined,
        backgroundColor: variant() === "solid" ? palette().ink : variant() === "filled" ? palette().fill : "transparent",
        justifyContent: "center",
      }}
    >
      {dot() ? <NSHView accessibilityElementsHidden class={tw(props.dotClass)}
        style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: palette().ink }} /> : null}
      {text(false) ? <NSHText
        class={tw(props.labelClass)} style={{
          ...(props.size === "large" ? typography.body : typography.caption),
          fontWeight: "500",
          color: variant() === "solid" ? palette().onSolid : variant() === "filled" ? palette().softInk : palette().ink,
          numberOfLines: 1,
        }}
      >
        {text(false)}
      </NSHText> : null}
    </NSHView>
  );
}

export interface AvatarProps extends TailwindProps {
  shape?: "circle" | "square" | "rounded";
  color?: ComponentColor;
  fallback?: JSX.Element;
  children?: JSX.Element;
  fallbackClass?: string;
  imageClass?: string;
  name?: string;
  src?: string | null;
  size?: number;
  accessibilityLabel?: string | null;
  fallbackDelay?: number;
  testID?: string;
  /** Native image status; use it only as a snapshot/diagnostic callback. */
  onStatusChange?: (status: AvatarStatus) => void;
}

export function Avatar(source: AvatarProps) {
  const props = useComponentStyles("Avatar", source, "fallbackClass", "imageClass");
  const theme = useTheme();
  const size = () => props.size ?? theme.metrics.control.medium;
  const radius = () => props.shape === "square" ? 0 : props.shape === "rounded" ? token("radius") : size() / 2;
  const palette = computed(() => props.color && componentPalette(props.color, theme.appearance === "highContrast"));
  return (
    <BaseAvatar
      class={tw(props)}
      name={props.name}
      src={props.src}
      fallback={props.fallback}
      fallbackDelay={props.fallbackDelay}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      onStatusChange={props.onStatusChange ? ({ status }) => props.onStatusChange?.(status) : undefined}
      style={{
        width: size(),
        height: size(),
        borderRadius: radius(),
        borderWidth: 1,
        borderColor: palette()?.ink ?? token("border"),
        backgroundColor: palette()?.fill ?? token("muted"),
        alignItems: "center",
        justifyContent: "center",
      }}
      fallbackStyle={{
        alignItems: "center",
        justifyContent: "center",
      }}
      imageClass={tw(props.imageClass)}
      imageStyle={{ borderRadius: radius() }}
      fallbackClass={tw(props.fallbackClass, palette() ? `text-[${palette()?.softInk.replaceAll(" ", "_")}]` : "text-foreground")}
    >{props.children}</BaseAvatar>
  );
}
