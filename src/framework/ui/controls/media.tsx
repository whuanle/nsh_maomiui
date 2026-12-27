import { useComponentStyles } from "../design/component-styles";
import { tw, focusRing, type TailwindProps } from "../design/tailwind";
import { cleanup, effect, Image as NativeImage, Scroll as NativeScroll, signal, split, Text, token, untracked, View,
  type ImageProps as NativeImageProps, type ImageStyle, type JSX, type ScrollProps as NativeScrollProps,
  type ScrollRef, type ViewStyle } from "nsh";
import { AvatarGroup as BaseAvatarGroup } from "nsh/base";
import { useI18n } from "../design/i18n";
import { Avatar, type AvatarProps } from "./primitives";
import { typography, useTheme } from "../design/theme";
import { componentPalette, type ComponentColor } from "../design/variants";

export interface AvatarGroupProps extends TailwindProps {
  overflowClass?: string;
  overflowLabelClass?: string;
  itemClass?: string;
  shape?: AvatarProps["shape"];
  color?: ComponentColor;
  overlap?: number;
  items: readonly (Omit<AvatarProps, "size"> & { name: string })[];
  max?: number;
  total?: number;
  size?: number;
  overflowLabel?: (count: number) => string;
  accessibilityLabel?: string;
  testID?: string;
}

export function AvatarGroup(source: AvatarGroupProps) {
  const props = useComponentStyles("AvatarGroup", source, "overflowClass", "overflowLabelClass", "itemClass");
  const theme = useTheme();
  const i18n = useI18n();
  const size = () => props.size ?? theme.metrics.control.medium;
  const limit = () => Math.max(0, Math.floor(props.max ?? 3));
  const total = () => Math.max(props.items.length, Math.floor(props.total ?? 0));
  const hidden = () => total() - Math.min(limit(), props.items.length);
  const overlap = () => Math.min(size() - 1, Math.max(0, props.overlap ?? 0));
  const palette = () => props.color && componentPalette(props.color, theme.appearance === "highContrast");
  return (
    <BaseAvatarGroup class={tw(props)} limit={limit()} total={total()} testID={props.testID}
      accessibilityLabel={props.accessibilityLabel} style={{ flexDirection: "row", gap: overlap() ? 0 : 4, alignItems: "center" }}
      overflowAccessibilityLabel={props.overflowLabel?.(hidden()) ?? i18n.t("avatar.more", { count: i18n.formatNumber(hidden()) })}
      overflowClass={tw(props.overflowClass)} overflowStyle={{ minWidth: size(), height: size(), paddingHorizontal: 4,
        marginStart: limit() && props.items.length ? -overlap() : 0,
        borderRadius: props.shape === "square" ? 0 : props.shape === "rounded" ? token("radius") : size() / 2,
        alignItems: "center", justifyContent: "center", backgroundColor: palette()?.fill ?? token("secondary") }}
      overflow={<Text class={tw(props.overflowLabelClass)} style={{ ...typography.body, color: palette()?.softInk ?? token("foreground") }}>
        {"+" + i18n.formatNumber(hidden())}
      </Text>}>
      {props.items.slice(0, limit()).map((item, index) => (
        <Avatar name={item.name} testID={item.testID} src={item.src} accessibilityLabel={item.accessibilityLabel}
          fallback={item.fallback} fallbackDelay={item.fallbackDelay} onStatusChange={item.onStatusChange}
          fallbackClass={item.fallbackClass} imageClass={item.imageClass} classList={item.classList}
          size={size()} color={item.color ?? props.color} shape={item.shape ?? props.shape}
          class={[index && overlap() ? `-ms-[${overlap()}px]` : "", props.itemClass, item.class].filter(Boolean).join(" ")}>
          {item.children}
        </Avatar>
      ))}
    </BaseAvatarGroup>
  );
}

export type ImageStatus = "idle" | "loading" | "loaded" | "error";
export interface ImageProps extends TailwindProps, Pick<NativeImageProps,
  "onLoad" | "onError" | "onLoadStart" | "onLoadEnd" | "onProgress" | "placeholder" | "blurRadius" | "fadeDuration" | "testID"> {
  imageClass?: string;
  fallbackClass?: string;
  variant?: "plain" | "outlined" | "shadow";
  shape?: AvatarProps["shape"];
  color?: ComponentColor;
  objectPosition?: string;
  src: NativeImageProps["src"] | null;
  alt: string;
  loading?: JSX.Element;
  fallback?: JSX.Element;
  onStatusChange?: (status: ImageStatus) => void;
  aspectRatio?: number;
  objectFit?: ImageStyle["objectFit"];
  tintColor?: ImageStyle["tintColor"];
  style?: ViewStyle;
}

export type SvgProps = Omit<ImageProps, "src"> & (
  | { src: ImageProps["src"]; xml?: never }
  | { xml: string | null; src?: never }
);

/** Display SVG as an image. The host decodes the document without inserting it into the page. */
export function Svg(source: SvgProps) {
  const props = useComponentStyles("Svg", source, "imageClass", "fallbackClass");
  return renderImage(props, true);
}

export function Image(source: ImageProps) {
  const props = useComponentStyles("Image", source, "imageClass", "fallbackClass");
  return renderImage(props, false);
}

function renderImage(props: ImageProps | SvgProps, vector: boolean) {
  const theme = useTheme();
  const i18n = useI18n();
  const shape = () => props.shape ?? (vector ? "square" : "rounded");
  const border = () => props.color ? componentPalette(props.color, theme.appearance === "highContrast").ink : token("border");
  // Changing src disposes the old native image and its listeners together.
  return () => {
    const xml = "xml" in props ? props.xml?.trim() : undefined;
    const src = xml ? "data:image/svg+xml," + encodeURIComponent(xml) : props.src;
    const status = signal<ImageStatus>(src ? "loading" : "idle");
    let active = true;
    cleanup(() => { active = false; });
    effect(() => {
      const value = status();
      untracked(() => props.onStatusChange?.(value));
    });
    return (
      <View accessible class={tw(props)} role="image" testID={props.testID} accessibilityLabel={props.alt}
        accessibilityElementsHidden={!props.alt} accessibilityState={{ busy: status() === "loading" }}
        style={[{ alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: vector ? "transparent" : token("muted"),
          borderRadius: shape() === "circle" ? 9999 : shape() === "square" ? 0 : token("radius"),
          borderWidth: props.variant === "outlined" ? 1 : 0, borderColor: border(),
          boxShadow: props.variant === "shadow" ? "0 3px 8px #10204030" : "none",
          aspectRatio: props.shape === "circle" ? 1 : props.aspectRatio ?? 1 }, props.style]}>
        {src && status() !== "error" ? (
          <NativeImage class={tw(props.imageClass)} src={src} accessibilityElementsHidden fadeDuration={theme.motion === "reduced" ? 0 : props.fadeDuration}
            placeholder={props.placeholder} blurRadius={props.blurRadius}
            onLoadStart={props.onLoadStart} onLoadEnd={props.onLoadEnd} onProgress={props.onProgress}
            style={{ position: "absolute", width: "100%", height: "100%", objectFit: props.objectFit ?? (vector ? "contain" : "cover"),
              objectPosition: props.objectPosition, tintColor: props.tintColor }}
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
          <Text class={tw(props.fallbackClass)} style={{ ...typography.caption, color: token("muted-foreground") }}>{props.alt || i18n.t("image.error")}</Text>
        )}
        {status() === "loading" ? props.loading : null}
      </View>
    );
  };
}

export type { ScrollRef, ScrollEvent } from "nsh";
export interface ScrollProps extends Pick<NativeScrollProps, "class" | "classList" | "contentClass" | "children" | "style" | "contentStyle" | "scrollbar" |
  "refreshing" | "onRefresh" | "zoomable" | "zoomScale" | "minimumZoomScale" | "maximumZoomScale" | "centerContent" |
  "keyboardDismissMode" | "scrollValue" | "pullValue" | "bouncesZoom" |
  "contentOffset" | "onScroll" | "onScrollEnd" | "scrollEventThrottle" | "keyboardShouldPersistTaps" | "accessibilityLabel" |
  "testID" | "focusable" | "scrollable" | "smoothWheel"> {
  direction?: "horizontal" | "vertical";
  scrollRef?: (ref: ScrollRef) => void;
}

export function Scroll(source: ScrollProps) {
  const props = useComponentStyles("Scroll", source, "contentClass");
  const theme = useTheme();
  const [options, native] = split(props, ["class", "classList", "direction", "scrollRef", "smoothWheel", "children"] as const);
  return (
    <NativeScroll {...native} class={tw(options, focusRing)} horizontal={options.direction === "horizontal"}
      ref={(ref) => options.scrollRef?.(ref)} smoothWheel={theme.motion === "normal" && options.smoothWheel}
      role="region">
      {options.children}
    </NativeScroll>
  );
}
