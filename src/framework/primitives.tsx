import type { JSX, TextProps, ViewProps, ViewStyle } from "nsh";
import { Text as NSHText, token, View as NSHView } from "nsh";
import { typography, useTheme } from "./theme";
import { Avatar as BaseAvatar, type AvatarStatus } from "nsh/base";

export interface ViewPropsWithChildren extends Omit<ViewProps, "children"> {
  children?: JSX.Element;
}

export function View(props: ViewPropsWithChildren) {
  return <NSHView {...props}>{props.children}</NSHView>;
}

export interface TextPropsWithChildren extends Omit<TextProps, "children"> {
  children?: JSX.Element | string | number;
}

export function Text(props: TextPropsWithChildren) {
  return <NSHText {...props}>{props.children}</NSHText>;
}

export interface IconProps {
  glyph: string;
  size?: number;
  color?: string;
  accessibilityLabel?: string;
  testID?: string;
}

export function Icon(props: IconProps) {
  return (
    <NSHText
      testID={props.testID}
      accessibilityElementsHidden={!props.accessibilityLabel}
      accessibilityLabel={props.accessibilityLabel}
      style={{ fontSize: props.size ?? 16, lineHeight: props.size ?? 16, color: props.color ?? token("foreground") }}
    >
      {props.glyph}
    </NSHText>
  );
}

export interface SpacerProps {
  size?: number;
  testID?: string;
}

export function Spacer(props: SpacerProps) {
  return (
    <NSHView
      testID={props.testID}
      accessibilityElementsHidden
      style={props.size === undefined ? { flex: 1, alignSelf: "stretch" } : { width: props.size, height: props.size }}
    />
  );
}

export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  thickness?: number;
  testID?: string;
  style?: ViewStyle;
}

export function Separator(props: SeparatorProps) {
  const orientation = props.orientation ?? "vertical";
  const thickness = props.thickness ?? 1;
  return (
    <NSHView
      testID={props.testID}
      accessibilityElementsHidden
      style={[
        orientation === "horizontal"
          ? { height: thickness, alignSelf: "stretch", backgroundColor: token("border") }
          : { width: thickness, alignSelf: "stretch", backgroundColor: token("border") },
        props.style,
      ]}
    />
  );
}

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  outline?: boolean;
  testID?: string;
}

export function Badge(props: BadgeProps) {
  const theme = useTheme();
  const toneColor = () => {
    if (props.tone === "danger") return token("destructive");
    if (props.tone === "success") return token("chart-2");
    if (props.tone === "warning") return token("chart-4");
    if (props.tone === "accent") return token("primary");
    return token("foreground");
  };
  const outlined = () => props.outline || theme.appearance === "highContrast";
  return (
    <NSHView
      testID={props.testID}
      accessibilityLabel={props.label}
      style={{
        minHeight: 20,
        paddingHorizontal: 8,
        borderRadius: 10,
        borderWidth: outlined() ? 1 : 0,
        borderColor: outlined() ? toneColor() : undefined,
        backgroundColor: outlined() ? "transparent" : token("muted"),
        justifyContent: "center",
      }}
    >
      <NSHText
        style={{
          ...typography.caption,
          fontWeight: "500",
          color: toneColor(),
          numberOfLines: 1,
        }}
      >
        {props.label}
      </NSHText>
    </NSHView>
  );
}

export interface AvatarProps {
  name?: string;
  src?: string | null;
  size?: number;
  accessibilityLabel?: string | null;
  fallbackDelay?: number;
  testID?: string;
  /** Native image status; use it only as a snapshot/diagnostic callback. */
  onStatusChange?: (status: AvatarStatus) => void;
}

export function Avatar(props: AvatarProps) {
  const theme = useTheme();
  const size = () => props.size ?? theme.metrics.control.medium;
  return (
    <BaseAvatar
      name={props.name}
      src={props.src}
      fallbackDelay={props.fallbackDelay}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      onStatusChange={props.onStatusChange ? ({ status }) => props.onStatusChange?.(status) : undefined}
      style={{
        width: size(),
        height: size(),
        borderRadius: size() / 2,
        borderWidth: 1,
        borderColor: token("border"),
        backgroundColor: token("muted"),
        alignItems: "center",
        justifyContent: "center",
      }}
      fallbackStyle={{
        alignItems: "center",
        justifyContent: "center",
      }}
      fallbackClass="text-foreground"
    />
  );
}
