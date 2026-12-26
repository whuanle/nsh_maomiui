import { cleanup, effect, Image as NativeImage, Scroll as NativeScroll, signal, split, Text, token, untracked, View,
  type ImageProps as NativeImageProps, type ImageStyle, type JSX, type ScrollProps as NativeScrollProps,
  type ScrollRef, type ViewStyle } from "nsh";
import { AvatarGroup as BaseAvatarGroup } from "nsh/base";
import { useI18n } from "./i18n";
import { Avatar, type AvatarProps } from "./primitives";
import { typography, useTheme } from "./theme";

export interface AvatarGroupProps {
  items: readonly (Omit<AvatarProps, "size"> & { name: string })[];
  max?: number;
  total?: number;
  size?: number;
  overflowLabel?: (count: number) => string;
  accessibilityLabel?: string;
  testID?: string;
}

export function AvatarGroup(props: AvatarGroupProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const size = () => props.size ?? theme.metrics.control.medium;
  const limit = () => Math.max(0, Math.floor(props.max ?? 3));
  const total = () => Math.max(props.items.length, Math.floor(props.total ?? 0));
  const hidden = () => total() - Math.min(limit(), props.items.length);
  return (
    <BaseAvatarGroup limit={limit()} total={total()} testID={props.testID}
      accessibilityLabel={props.accessibilityLabel} style={{ flexDirection: "row", gap: 4, alignItems: "center" }}
      overflowAccessibilityLabel={props.overflowLabel?.(hidden()) ?? i18n.t("avatar.more", { count: i18n.formatNumber(hidden()) })}
      overflowStyle={{ minWidth: size(), height: size(), paddingHorizontal: 4, borderRadius: size() / 2,
        alignItems: "center", justifyContent: "center", backgroundColor: token("secondary") }}
      overflow={<Text style={{ ...typography.body, color: token("foreground") }}>{"+" + i18n.formatNumber(hidden())}</Text>}>
      {props.items.slice(0, limit()).map((item) => <Avatar {...item} size={size()} />)}
    </BaseAvatarGroup>
  );
}

export type ImageStatus = "idle" | "loading" | "loaded" | "error";
export interface ImageProps extends Pick<NativeImageProps, "onLoad" | "onError" | "testID"> {
  src: NativeImageProps["src"] | null;
  alt: string;
  loading?: JSX.Element;
  fallback?: JSX.Element;
  onStatusChange?: (status: ImageStatus) => void;
  aspectRatio?: number;
  objectFit?: ImageStyle["objectFit"];
  style?: ViewStyle;
}

export function Image(props: ImageProps) {
  const theme = useTheme();
  const i18n = useI18n();
  // Changing src disposes the old native image and its listeners together.
  return () => {
    const src = props.src;
    const status = signal<ImageStatus>(src ? "loading" : "idle");
    let active = true;
    cleanup(() => { active = false; });
    effect(() => {
      const value = status();
      untracked(() => props.onStatusChange?.(value));
    });
    return (
      <View accessible role="image" testID={props.testID} accessibilityLabel={props.alt}
        accessibilityElementsHidden={!props.alt} accessibilityState={{ busy: status() === "loading" }}
        style={[{ alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: token("muted"),
          borderRadius: token("radius"), aspectRatio: props.aspectRatio ?? 1 }, props.style]}>
        {src && status() !== "error" ? (
          <NativeImage src={src} accessibilityElementsHidden fadeDuration={theme.motion === "reduced" ? 0 : undefined}
            style={{ position: "absolute", width: "100%", height: "100%", objectFit: props.objectFit ?? "cover" }}
            onLoad={(event) => {
              if (!active) return;
              status.set("loaded");
              props.onLoad?.(event);
            }}
            onError={(event) => {
              if (!active) return;
              status.set("error");
              props.onError?.(event);
            }} />
        ) : props.fallback ?? (
          <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{props.alt || i18n.t("image.error")}</Text>
        )}
        {status() === "loading" ? props.loading : null}
      </View>
    );
  };
}

export type { ScrollRef, ScrollEvent } from "nsh";
export interface ScrollProps extends Pick<NativeScrollProps, "children" | "style" | "contentStyle" | "scrollbar" |
  "contentOffset" | "onScroll" | "onScrollEnd" | "scrollEventThrottle" | "keyboardShouldPersistTaps" | "accessibilityLabel" |
  "testID" | "focusable" | "scrollable" | "smoothWheel"> {
  direction?: "horizontal" | "vertical";
  scrollRef?: (ref: ScrollRef) => void;
}

export function Scroll(props: ScrollProps) {
  const theme = useTheme();
  const [options, native] = split(props, ["direction", "scrollRef", "smoothWheel", "children"] as const);
  return (
    <NativeScroll {...native} horizontal={options.direction === "horizontal"}
      ref={(ref) => options.scrollRef?.(ref)} smoothWheel={theme.motion === "normal" && options.smoothWheel}
      role="region" focusVisibleStyle={{ outlineColor: token("ring"), outlineWidth: 2, outlineStyle: "solid" }}>
      {options.children}
    </NativeScroll>
  );
}
