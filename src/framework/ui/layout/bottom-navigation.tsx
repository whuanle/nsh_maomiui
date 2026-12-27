import { useComponentStyles } from "../design/component-styles";
import { tw, type TailwindProps } from "../design/tailwind";
import { Canvas, computed, Path2D, platform, safeAreaInsets, signal, Text, token, View } from "nsh";
import { Tab, Tabs } from "nsh/base";
import { isAvailable, TabBar } from "nsh/mobile";
import type { TabOption } from "../composites/composites";
import { typography, useTheme } from "../design/theme";
import { componentPalette, type ComponentColor } from "../design/variants";

export interface BottomNavigationIcon {
  /** SF Symbol name and Android drawable name, respectively. */
  ios: string;
  android: string;
  /** Stroked path in a 24 × 24 coordinate system for the cross-platform bar. */
  path: string;
}

const icons = {
  home: {
    ios: "house", android: "android:ic_menu_view",
    path: "M3 10 12 3 21 10V20H15V14H9V20H3Z",
  },
  orders: {
    ios: "list.bullet.rectangle", android: "android:ic_menu_agenda",
    path: "M5 3H19V21L15.5 19 12 21 8.5 19 5 21ZM9 8H15M9 12H15",
  },
  chart: {
    ios: "chart.bar", android: "android:ic_menu_sort_by_size",
    path: "M3 20H21M5 16V11H8V16ZM11 16V4H14V16ZM17 16V8H20V16Z",
  },
  inbox: {
    ios: "tray", android: "android:ic_dialog_email",
    path: "M3 13 6 5H18L21 13V19H3ZM3 13H8L10 16H14L16 13H21",
  },
  settings: {
    ios: "slider.horizontal.3", android: "android:ic_menu_preferences",
    path: "M3 6H7M11 6H21M3 12H13M17 12H21M3 18H7M11 18H21M7 4V8H11V4ZM13 10V14H17V10ZM7 16V20H11V16Z",
  },
  more: {
    ios: "ellipsis.circle", android: "android:ic_menu_more",
    path: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM8 12h.1M12 12h.1M16 12h.1",
  },
} satisfies Record<string, BottomNavigationIcon>;

export interface BottomNavigationItem<T extends string = string> extends TabOption<T> {
  icon: keyof typeof icons | BottomNavigationIcon;
  /** Empty string for a dot, null or undefined for no badge. */
  badge?: string | null;
  accessibilityLabel?: string;
  testID?: string;
}

export interface BottomNavigationProps<T extends string = string> extends TailwindProps {
  color?: ComponentColor;
  badgeColor?: ComponentColor;
  badgeLabelClass?: string;
  indicatorClass?: string;
  labelVisibility?: "always" | "selected" | "never";
  itemClass?: string;
  labelClass?: string;
  badgeClass?: string;
  items: readonly BottomNavigationItem<T>[];
  value: T;
  onValueChange: (key: T) => void;
  /** Auto uses the system bar where available. Explicit styles also work in previews. */
  appearance?: "auto" | "ios" | "android" | "standard";
  /** Disable inset padding for a styled bar embedded inside a panel. */
  safeArea?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

function iconFor(item: BottomNavigationItem) {
  return typeof item.icon === "string" ? icons[item.icon] : item.icon;
}

function NativeBar<T extends string>(props: BottomNavigationProps<T>) {
  const revision = signal(0);
  const index = () => {
    const selected = props.items.findIndex(item => item.key === props.value);
    return selected < 0 ? props.items.length : selected;
  };
  return () => {
    void revision();
    return (
      <TabBar class={tw(props)} testID={props.testID} accessibilityLabel={props.accessibilityLabel}
        style={{ flexShrink: 0, alignSelf: "stretch" }}
        items={props.items.map(item => ({
          title: item.label, badge: item.badge,
          icon: platform.os === "ios" ? iconFor(item).ios : iconFor(item).android,
        }))}
        selectedIndex={index()}
        onChange={event => {
          const item = props.items[event.index];
          if (!item || item.disabled) return;
          props.onValueChange(item.key);
          // Native controls select immediately. Restore the controlled selection
          // if a navigation guard kept the page open and the prop did not change.
          if (props.value !== item.key) revision.set(revision() + 1);
        }} />
    );
  };
}

function NavigationBadge(props: TailwindProps & { text: string; color?: ComponentColor; labelClass?: string }) {
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "danger", theme.appearance === "highContrast"));
  const dot = () => props.text === "";
  return (
    <View accessibilityElementsHidden class={tw(props)} style={{
      position: "absolute", top: -3, left: 16, height: dot() ? 8 : 16, minWidth: dot() ? 8 : 16,
      maxWidth: 34, paddingHorizontal: dot() ? 0 : 4, borderRadius: 8, backgroundColor: palette().ink,
      alignItems: "center", justifyContent: "center",
    }}>
      <If when={!dot()}>
        <Text class={tw(props.labelClass)} style={{ fontSize: 10, lineHeight: 14, fontWeight: "700", numberOfLines: 1,
          color: palette().onSolid }}>{props.text}</Text>
      </If>
    </View>
  );
}

function StyledBar<T extends string>(props: BottomNavigationProps<T>) {
  const theme = useTheme();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  const insets = safeAreaInsets();
  const appearance = () => props.appearance === "auto" || !props.appearance ? platform.os : props.appearance;
  const ios = () => appearance() === "ios";
  const android = () => appearance() === "android";
  return (
    <Tabs class={tw(props)} testID={props.testID} orientation="horizontal" accessibilityLabel={props.accessibilityLabel}
      style={{
        flexDirection: "row", flexShrink: 0, alignSelf: "stretch", justifyContent: "center",
        borderTopWidth: 1, borderColor: token("border"), backgroundColor: token("card"),
        paddingLeft: props.safeArea === false ? 0 : insets().left,
        paddingRight: props.safeArea === false ? 0 : insets().right,
        paddingBottom: props.safeArea === false ? 0 : insets().bottom,
      }}>
      {props.items.map(item => {
        const selected = () => props.value === item.key;
        const color = () => selected() ? palette().ink : token("muted-foreground");
        const path = new Path2D(iconFor(item).path);
        return (
          <Tab class={tw(props.itemClass, "hover:bg-secondary! active:opacity-70! disabled:opacity-45! focus-visible:border-ring!")} testID={item.testID} selected={selected()} disabled={item.disabled}
            accessibilityLabel={item.accessibilityLabel ?? item.label}
            accessibilityDescription={item.badge || undefined}
            onPress={() => { if (!item.disabled) props.onValueChange(item.key); }}
            style={{ flex: 1, minWidth: 0, maxWidth: 168, minHeight: ios() ? 56 : 66, gap: 2,
              alignItems: "center", justifyContent: "center", borderWidth: 2,
              borderColor: "transparent", borderRadius: 8 }}>
            <View class={tw(props.indicatorClass)} style={{ width: android() ? 60 : 46, maxWidth: "100%", height: ios() ? 26 : 30,
              borderRadius: 16, alignItems: "center", justifyContent: "center",
              backgroundColor: selected() && !ios() ? (props.color ? palette().fill : token("accent")) : "transparent" }}>
              <View style={{ width: 24, height: 24 }}>
                <Canvas accessibilityElementsHidden style={{ width: 24, height: 24 }}
                  draw={cx => {
                    cx.strokeStyle = color();
                    cx.lineWidth = selected() ? 2.3 : 1.8;
                    cx.lineCap = "round";
                    cx.lineJoin = "round";
                    cx.stroke(path);
                  }} />
                <If when={item.badge != null}>
                  <NavigationBadge class={props.badgeClass} color={props.badgeColor} labelClass={props.badgeLabelClass} text={item.badge ?? ""} />
                </If>
              </View>
            </View>
            <If when={props.labelVisibility !== "never" && (props.labelVisibility !== "selected" || selected())}>
              <Text class={tw(props.labelClass)} style={{ ...typography.caption, fontSize: ios() ? 11 : 12, numberOfLines: 1,
                maxWidth: "100%", color: color(), fontWeight: selected() ? "700" : "500" }}>{item.label}</Text>
            </If>
          </Tab>
        );
      })}
    </Tabs>
  );
}

export function BottomNavigation<T extends string>(source: BottomNavigationProps<T>) {
  const props = useComponentStyles("BottomNavigation", source,
    "badgeLabelClass", "indicatorClass", "itemClass", "labelClass", "badgeClass");
  // TabBar has no per-item disabled state. Keep keyboard and touch semantics
  // consistent by using the styled tabs for such menus.
  const mode = computed(() => {
    if (!props.items.length) return "empty";
    if (isAvailable && !props.itemClass && !props.labelClass && !props.badgeClass && !props.indicatorClass
      && !props.color && !props.badgeColor && !props.badgeLabelClass && !props.labelVisibility
      && (!props.appearance || props.appearance === "auto")
      && !props.items.some(item => item.disabled)) return "native";
    return "styled";
  });
  return () => {
    if (mode() === "empty") return null;
    return mode() === "native" ? <NativeBar {...props} /> : <StyledBar {...props} />;
  };
}
