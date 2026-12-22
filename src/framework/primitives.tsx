import type { JSX, TextProps, TextStyle, ViewProps, ViewStyle } from "nsh";
import { Text as NSHText, token, View as NSHView } from "nsh";
import { Avatar as BaseAvatar, type AvatarStatus } from "nsh/base";

export interface ViewPropsWithChildren extends Omit<ViewProps, "children"> {
  children?: JSX.Element;
}

export function View(props: ViewPropsWithChildren) {
  return <NSHView {...props} />;
}

export interface TextPropsWithChildren extends Omit<TextProps, "children"> {
  children?: JSX.Element | string | number;
}

export function Text(props: TextPropsWithChildren) {
  return <NSHText {...props} />;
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
  const tone = props.tone ?? "neutral";
  const toneColor = tone === "danger" ? token("destructive") : tone === "accent" ? token("primary") : token("muted-foreground");
  return (
    <NSHView
      testID={props.testID}
      accessibilityLabel={props.label}
      style={{
        minHeight: 20,
        paddingHorizontal: 8,
        borderRadius: 10,
        borderWidth: props.outline ? 1 : 0,
        borderColor: props.outline ? toneColor : undefined,
        backgroundColor: props.outline ? "transparent" : tone === "neutral" ? token("muted") : token("accent"),
        justifyContent: "center",
      }}
    >
      <NSHText
        style={{
          fontSize: 12,
          lineHeight: 16,
          fontWeight: "500",
          color: tone === "neutral" ? token("foreground") : toneColor,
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
  const size = props.size ?? 32;
  return (
    <BaseAvatar
      name={props.name}
      src={props.src}
      fallbackDelay={props.fallbackDelay}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      onStatusChange={props.onStatusChange ? ({ status }) => props.onStatusChange?.(status) : undefined}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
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
      fallbackClass=""
    />
  );
}
