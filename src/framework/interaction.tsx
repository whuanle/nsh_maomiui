import { Overlay as NativeOverlay, signal, Text, token, View,
  type JSX, type OverlayProps as NativeOverlayProps, type ViewRef } from "nsh";
import { Button as BaseButton, Collapsible as BaseCollapsible, HoverCard as BaseHoverCard, Link as BaseLink,
  type HoverCardProps as BaseHoverCardProps, type LinkOpenWith, type OpenChangeReason } from "nsh/base";
import { typography, useTheme } from "./theme";

export interface LinkProps {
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

export function Link(props: LinkProps) {
  return (
    <BaseLink
      href={props.href} title={props.title} openWith={props.openWith ?? (props.onPress ? "app" : "system")}
      disabled={props.disabled} current={props.current} testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label} accessibilityHint={props.accessibilityHint}
      onOpen={({ href }) => props.onPress?.(href)}
      disabledStyle={{ opacity: 0.5 }} hoverStyle={{ opacity: 0.85 }} activeStyle={{ opacity: 0.7 }}
      focusVisibleStyle={{ outlineColor: token("ring"), outlineWidth: 2, outlineStyle: "solid" }}
    >
      <Text style={{ ...typography.body, color: token("primary"), textDecorationLine: "underline",
        fontWeight: props.current ? "600" : "400" }}>{props.label}</Text>
    </BaseLink>
  );
}

export interface CollapsibleProps {
  trigger: string;
  content: JSX.Element;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  reveal?: boolean;
  disabled?: boolean;
  testID?: string;
}

export function Collapsible(props: CollapsibleProps) {
  const theme = useTheme();
  const draft = signal(props.defaultOpen ?? false);
  const panel = signal<ViewRef | null>(null);
  const open = () => props.open ?? draft();
  return (
    <BaseCollapsible open={open()} reveal={props.reveal && theme.motion === "normal"}
      content={<View ref={panel.set} role="region" accessibilityLabel={props.trigger}>{props.content}</View>}>
      <BaseButton
        expanded={open()} disabled={props.disabled} testID={props.testID}
        accessibilityLabel={props.trigger} accessibilityControls={open() ? panel() : null}
        onPress={() => {
          if (props.disabled) return;
          const next = !open();
          if (props.open === undefined) draft.set(next);
          props.onOpenChange?.(next);
        }}
        style={{ minHeight: theme.metrics.control.medium, paddingHorizontal: theme.metrics.paddingX.medium,
          flexDirection: "row", alignItems: "center", gap: 8, borderRadius: token("radius") }}
        hoverStyle={{ backgroundColor: token("accent") }} disabledStyle={{ opacity: 0.5 }}
        focusVisibleStyle={{ outlineColor: token("ring"), outlineWidth: 2, outlineStyle: "solid" }}
      >
        <Text accessibilityElementsHidden style={{ color: token("muted-foreground") }}>{open() ? "−" : "+"}</Text>
        <Text style={{ ...typography.body, color: token("foreground") }}>{props.trigger}</Text>
      </BaseButton>
    </BaseCollapsible>
  );
}

function popupSurface() {
  const theme = useTheme();
  return () => ({
    padding: theme.metrics.panel, borderWidth: 1, borderRadius: token("radius"),
    borderColor: token("border"), backgroundColor: token("popover"),
  });
}

export interface HoverCardProps extends Pick<BaseHoverCardProps,
  "open" | "defaultOpen" | "closeDelay" | "placement" | "align" | "offset" | "margin" |
  "onOpen" | "onClose" | "onPosition" | "testID"> {
  trigger: JSX.Element;
  children: JSX.Element;
  delay?: number;
  onOpenChange?: (open: boolean, reason: OpenChangeReason) => void;
}

export function HoverCard(props: HoverCardProps) {
  const surface = popupSurface();
  return (
    <BaseHoverCard testID={props.testID} trigger={props.trigger} open={props.open} defaultOpen={props.defaultOpen}
      openDelay={props.delay} closeDelay={props.closeDelay} placement={props.placement} align={props.align}
      offset={props.offset ?? 4} margin={props.margin ?? 8} popupStyle={surface()}
      onOpenChange={({ open, reason }) => props.onOpenChange?.(open, reason)}
      onOpen={props.onOpen} onClose={props.onClose} onPosition={props.onPosition}>
      {props.children}
    </BaseHoverCard>
  );
}

export interface OverlayProps extends Pick<NativeOverlayProps,
  "placement" | "align" | "offset" | "margin" | "onPosition" | "testID" | "accessibilityLabel"> {
  open: boolean;
  anchor: ViewRef | null;
  children: JSX.Element;
  onOpenChange: (open: false, reason: "cancel" | "pressOutside") => void;
}

export function Overlay(props: OverlayProps) {
  const surface = popupSurface();
  return (
    <>
      {props.open && props.anchor ? (
        <NativeOverlay anchor={props.anchor} placement={props.placement} align={props.align}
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
