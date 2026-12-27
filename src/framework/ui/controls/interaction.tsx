import { useComponentStyles } from "../design/component-styles";
import { tw, focusRing, type TailwindProps } from "../design/tailwind";
import { Overlay as NativeOverlay, signal, Text, token, View,
  type JSX, type OverlayProps as NativeOverlayProps, type ViewRef } from "nsh";
import { Button as BaseButton, Collapsible as BaseCollapsible, HoverCard as BaseHoverCard, Link as BaseLink,
  type HoverCardProps as BaseHoverCardProps, type LinkOpenWith, type OpenChangeReason } from "nsh/base";
import { typography, useTheme } from "../design/theme";
import { componentPalette, type ComponentColor, type ControlSize } from "../design/variants";

export interface LinkProps extends TailwindProps {
  color?: ComponentColor;
  underline?: boolean;
  size?: ControlSize;
  labelClass?: string;
  label: string;
  href: string;
  title?: string;
  openWith?: LinkOpenWith;
  onPress?: (href: string) => void;
  current?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function Link(source: LinkProps) {
  const props = useComponentStyles("Link", source, "labelClass");
  const theme = useTheme();
  return (
    <BaseLink
      class={tw(props, focusRing + " disabled:opacity-50! hover:opacity-85! active:opacity-70!")}
      href={props.href} title={props.title} openWith={props.openWith ?? (props.onPress ? "app" : "system")}
      disabled={props.disabled} current={props.current} testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label} accessibilityHint={props.accessibilityHint}
      onOpen={({ href }) => props.onPress?.(href)}
    >
      <Text class={tw(props.labelClass)} style={{ ...typography.body,
        fontSize: props.size === "small" ? 12 : props.size === "large" ? 16 : 13,
        color: componentPalette(props.color ?? "primary", theme.appearance === "highContrast").ink,
        textDecorationLine: props.underline === false ? "none" : "underline",
        fontWeight: props.current ? "600" : "400" }}>{props.label}</Text>
    </BaseLink>
  );
}

export interface CollapsibleProps extends TailwindProps {
  size?: ControlSize;
  color?: ComponentColor;
  indicatorClass?: string;
  indicatorPosition?: "start" | "end";
  triggerClass?: string;
  contentClass?: string;
  labelClass?: string;
  trigger: string;
  content: JSX.Element;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  reveal?: boolean;
  disabled?: boolean;
  testID?: string;
}

export function Collapsible(source: CollapsibleProps) {
  const props = useComponentStyles("Collapsible", source,
    "indicatorClass", "triggerClass", "contentClass", "labelClass");
  const theme = useTheme();
  const draft = signal(props.defaultOpen ?? false);
  const panel = signal<ViewRef | null>(null);
  const open = () => props.open ?? draft();
  return (
    <BaseCollapsible class={tw(props)} open={open()} reveal={props.reveal && theme.motion === "normal"}
      content={<View class={tw(props.contentClass)} ref={panel.set} role="region" accessibilityLabel={props.trigger}>{props.content}</View>}>
      <BaseButton
        class={tw(props.triggerClass, focusRing + " hover:bg-accent! disabled:opacity-50!")}
        expanded={open()} disabled={props.disabled} testID={props.testID}
        accessibilityLabel={props.trigger} accessibilityControls={open() ? panel() : null}
        onPress={() => {
          if (props.disabled) return;
          const next = !open();
          if (props.open === undefined) draft.set(next);
          props.onOpenChange?.(next);
        }}
        style={{ minHeight: theme.metrics.control[props.size ?? "medium"], paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
          flexDirection: props.indicatorPosition === "end" ? "row-reverse" : "row", alignItems: "center",
          justifyContent: props.indicatorPosition === "end" ? "space-between" : "flex-start", gap: 8, borderRadius: token("radius") }}
      >
        <Text class={tw(props.indicatorClass)} accessibilityElementsHidden style={{
          color: props.color ? componentPalette(props.color, theme.appearance === "highContrast").ink : token("muted-foreground")
        }}>{open() ? "−" : "+"}</Text>
        <Text class={tw(props.labelClass)} style={{ ...typography.body, color: token("foreground") }}>{props.trigger}</Text>
      </BaseButton>
    </BaseCollapsible>
  );
}

interface PopupAppearance {
  variant?: "outlined" | "filled" | "plain";
  color?: ComponentColor;
  size?: ControlSize;
}

function popupSurface(props: PopupAppearance) {
  const theme = useTheme();
  const palette = () => componentPalette(props.color ?? "primary", theme.appearance === "highContrast");
  return () => ({
    padding: props.size === "small" ? 8 : props.size === "large" ? 24 : theme.metrics.panel,
    borderWidth: props.variant === "plain" ? 0 : 1, borderRadius: token("radius"),
    borderColor: props.color ? palette().ink : token("border"),
    backgroundColor: props.variant === "filled" ? palette().fill : token("popover"),
  });
}

export interface HoverCardProps extends TailwindProps, PopupAppearance, Pick<BaseHoverCardProps,
  "open" | "defaultOpen" | "closeDelay" | "placement" | "align" | "offset" | "margin" |
  "onOpen" | "onClose" | "onPosition" | "testID"> {
  triggerClass?: string;
  trigger: JSX.Element;
  children: JSX.Element;
  delay?: number;
  onOpenChange?: (open: boolean, reason: OpenChangeReason) => void;
}

export function HoverCard(source: HoverCardProps) {
  const props = useComponentStyles("HoverCard", source, "triggerClass");
  const surface = popupSurface(props);
  return (
    <BaseHoverCard popupClass={tw(props)} class={tw(props.triggerClass)} testID={props.testID} trigger={props.trigger} open={props.open} defaultOpen={props.defaultOpen}
      openDelay={props.delay} closeDelay={props.closeDelay} placement={props.placement} align={props.align}
      offset={props.offset ?? 4} margin={props.margin ?? 8} popupStyle={surface()}
      onOpenChange={({ open, reason }) => props.onOpenChange?.(open, reason)}
      onOpen={props.onOpen} onClose={props.onClose} onPosition={props.onPosition}>
      {props.children}
    </BaseHoverCard>
  );
}

export interface OverlayProps extends TailwindProps, PopupAppearance, Pick<NativeOverlayProps,
  "placement" | "align" | "offset" | "margin" | "onPosition" | "testID" | "accessibilityLabel"> {
  open: boolean;
  anchor: ViewRef | null;
  children: JSX.Element;
  onOpenChange: (open: false, reason: "cancel" | "pressOutside") => void;
}

export function Overlay(source: OverlayProps) {
  const props = useComponentStyles("Overlay", source);
  const surface = popupSurface(props);
  return (
    <>
      {props.open && props.anchor ? (
        <NativeOverlay class={tw(props)} anchor={props.anchor} placement={props.placement} align={props.align}
          offset={props.offset ?? 4} margin={props.margin ?? 8} onPosition={props.onPosition}
          onCancel={() => props.onOpenChange(false, "cancel")}
          onPressOutside={() => props.onOpenChange(false, "pressOutside")}
          role="region" accessibilityLabel={props.accessibilityLabel} testID={props.testID} style={surface()}>
          {props.children}
        </NativeOverlay>
      ) : null}
    </>
  );
}
