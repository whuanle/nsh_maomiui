import { Scroll, Text, View, type JSX } from "nsh";
import { Button, Tab, Tabs } from "nsh/base";
import { useTheme } from "maomi-ui";
import type { GlassDockItem, GlassDockProps } from "./dock";
import { GlassSurface, useGlass, type GlassSurfaceProps } from "./surface";

const focus = "focus-visible:outline-2! focus-visible:outline-ring! disabled:opacity-50! active:opacity-75!";
const row = { flexDirection: "row", alignItems: "center" } as const;
type Control = Pick<GlassSurfaceProps, "tone" | "testID" | "style" | "class" | "accessibilityLabel">;

export interface GlassButtonProps extends Control {
  label: string;
  icon?: (color: string) => JSX.Element;
  iconOnly?: boolean;
  variant?: "primary" | "secondary" | "ghost";
  size?: "small" | "medium" | "large";
  disabled?: boolean;
  selected?: boolean;
  expanded?: boolean;
  onPress(): void;
}

// Buttons and segments share the parent surface's sampling pass, even in long lists.
export function GlassButton(props: GlassButtonProps) {
  const glass = useGlass(props);
  const theme = useTheme();
  const height = () => props.size === "small" ? 32 : props.size === "large" ? 44 : 38;
  const primary = () => props.variant === "primary" || !!props.selected;
  const only = () => !!props.iconOnly && !!props.icon;
  const color = () => primary() ? glass().selectedInk : glass().ink;
  const contrast = () => theme.appearance === "highContrast";
  return <Button class={[focus, props.class].filter(Boolean).join(" ")} testID={props.testID}
    accessibilityLabel={props.accessibilityLabel ?? props.label} disabled={props.disabled}
    selected={props.selected} expanded={props.expanded} onPress={() => { if (!props.disabled) props.onPress(); }}
    style={[{ ...row, justifyContent: "center", gap: 7, height: height(), borderRadius: height() / 2,
      width: only() ? height() : undefined, paddingHorizontal: only() ? 0 : props.size === "small" ? 12 : 17,
      borderWidth: 1, cursor: "pointer", borderColor: contrast() ? glass().ink : primary() || props.variant === "ghost"
        ? "transparent" : glass().dark ? "#ffffff50" : "#18204340",
      backgroundColor: primary() ? glass().ink : contrast() ? glass().selectedInk : props.variant === "ghost"
        ? "transparent" : glass().dark ? "#19173888" : "#ffffff77",
      transitionProperty: "background-color, opacity", transitionDuration: theme.motion === "normal" ? 140 : 0 }, props.style]}
    hoverStyle={primary() ? { opacity: .85 } : contrast() ? { backgroundColor: theme.tokens.accent }
      : { backgroundColor: glass().dark ? "#ffffff29" : "#ffffffb0" }}>
    {props.icon?.(color())}
    <If when={!only()}>
      <Text style={{ fontSize: props.size === "large" ? 15 : 13, fontWeight: "600", numberOfLines: 1,
        flexShrink: 1, color: color() }}>{props.label}</Text>
    </If>
  </Button>;
}

export interface GlassSegmentedProps<T extends string = string> extends Control {
  items: readonly Omit<GlassDockItem<T>, "icon">[];
  value: T;
  disabled?: boolean;
  itemHeight?: number;
  renderItem?: (key: T, selected: boolean, color: string) => JSX.Element;
  onValueChange(key: T): void;
}

export function GlassSegmented<T extends string>(props: GlassSegmentedProps<T>) {
  const glass = useGlass(props);
  const theme = useTheme();
  const contrast = () => theme.appearance === "highContrast";
  return <View class={props.class} style={[{ borderRadius: 21, padding: 3, borderWidth: 1,
    borderColor: contrast() ? glass().ink : "#ffffff38", backgroundColor: contrast() ? glass().selectedInk :
      glass().dark ? "#14133456" : "#ffffff57" }, props.style]}>
    <Tabs orientation="horizontal" accessibilityLabel={props.accessibilityLabel} testID={props.testID}
      indicatorStyle={{ top: 0, bottom: 0, borderRadius: 18, backgroundColor: glass().ink }}
      style={{ flexDirection: "row", gap: 2 }}>
      <Each of={props.items} key={item => item.key}>{item => {
        const selected = () => item().key === props.value;
        const disabled = () => !!props.disabled || !!item().disabled;
        const color = () => selected() ? glass().selectedInk : glass().ink;
        return <Tab testID={item().testID} selected={selected()} disabled={disabled()} accessibilityLabel={item().label}
          class={focus} style={{ flex: 1, minWidth: 0, height: props.itemHeight ?? 32, alignItems: "center", justifyContent: "center",
            borderRadius: 18, cursor: "pointer" }}
          onPress={() => { if (!disabled() && !selected()) props.onValueChange(item().key); }}>
          {props.renderItem ? props.renderItem(item().key, selected(), color()) :
            <Text style={{ fontSize: 13, fontWeight: "600", numberOfLines: 1, color: color() }}>{item().label}</Text>}
        </Tab>;
      }}</Each>
    </Tabs>
  </View>;
}

export interface GlassSidebarProps<T extends string = string> extends Omit<GlassDockProps<T>, "items" | "labelVisibility"> {
  items: readonly (GlassDockItem<T> & { badge?: string; compactLabel?: string })[];
  compact?: boolean;
  header?: JSX.Element;
  footer?: JSX.Element;
}

/** Persistent header and footer surround a scrollable, keyboard-navigable list of destinations. */
export function GlassSidebar<T extends string>(props: GlassSidebarProps<T>) {
  const glass = useGlass(props);
  const compact = () => !!props.compact;
  return <GlassSurface class={props.class} classList={props.classList} tone={props.tone} material={props.material}
    renderBackdrop={props.renderBackdrop} settings={props.settings} blur={props.blur} fillOpacity={props.fillOpacity}
    style={[{ width: compact() ? 66 : 208, padding: compact() ? 9 : 13, gap: 18, borderRadius: 26 }, props.style]}>
    {props.header}
    <Scroll style={{ flex: 1 }} contentStyle={{ width: "100%", paddingVertical: 4 }}>
      <Tabs testID={props.testID} orientation="vertical" accessibilityLabel={props.accessibilityLabel}
        indicatorStyle={{ left: 0, right: 0, borderRadius: 15, backgroundColor: glass().ink }}
        style={{ gap: 6 }}>
        <Each of={props.items} key={item => item.key}>{item => {
          const selected = () => item().key === props.value;
          const color = () => selected() ? glass().selectedInk : glass().ink;
          const stacked = () => compact() && !!item().compactLabel;
          return <Tab selected={selected()} disabled={item().disabled} testID={item().testID} class={focus}
            accessibilityLabel={item().label} accessibilityDescription={item().badge}
            onPress={() => { if (!selected() && !item().disabled) props.onValueChange(item().key); }}
            hoverStyle={{ backgroundColor: selected() ? "transparent" : "#8786a333" }}
            style={{ ...row, flexDirection: stacked() ? "column" : "row", height: stacked() ? 54 : 46,
              gap: stacked() ? 3 : 12, cursor: "pointer", borderRadius: 15,
              justifyContent: compact() ? "center" : "flex-start", paddingHorizontal: compact() ? 0 : 14 }}>
            <View accessibilityElementsHidden>{item().icon(color(), selected())}</View>
            <If when={stacked()}>
              <Text style={{ fontSize: 11, color: color(), numberOfLines: 1 }}>{item().compactLabel}</Text>
            </If>
            <If when={!compact()}>
              <Text style={{ flex: 1, color: color(), fontSize: 14, fontWeight: selected() ? "700" : "500",
                numberOfLines: 1 }}>{item().label}</Text>
              <If when={!!item().badge}>
                <View style={{ backgroundColor: "#8786a33d", paddingHorizontal: 7, borderRadius: 10, paddingVertical: 2 }}>
                  <Text style={{ fontSize: 12, fontWeight: "600", color: color() }}>{item().badge}</Text>
                </View>
              </If>
            </If>
          </Tab>;
        }}</Each>
      </Tabs>
    </Scroll>
    {props.footer}
  </GlassSurface>;
}
