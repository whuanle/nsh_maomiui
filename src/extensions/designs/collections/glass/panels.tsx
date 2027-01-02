import { cleanup, createAnimatedValue, effect, keymap, signal, Text, View, type JSX, type Point } from "nsh";
import { Tab, Tabs } from "nsh/base";
import { GlassButton } from "./controls";
import { useI18n, useTheme } from "maomi-ui";
import { GlassSurface, useGlass, type GlassSurfaceProps } from "./surface";

export interface GlassPanelProps extends Pick<GlassSurfaceProps, "tone" | "settings" | "material" | "fillOpacity" |
  "blur" | "renderBackdrop" | "class" | "classList" | "testID" | "style" | "children"> {
  title: string;
  expanded: boolean;
  onExpandedChange(next: boolean): void;
  position?: Point;
  onMove?(next: Point): void;
  actions?: JSX.Element;
}

/** Only the grip handles dragging. A rejected move returns to the controlled position. */
export function GlassPanel(props: GlassPanelProps) {
  const glass = useGlass(props);
  const x = createAnimatedValue(0);
  const y = createAnimatedValue(0);
  const i18n = useI18n();
  const zh = () => i18n.locale().startsWith("zh");
  const move = (dx: number, dy: number) => {
    props.onMove?.({ x: (props.position?.x ?? 0) + dx, y: (props.position?.y ?? 0) + dy });
  };
  const focused = signal(false);
  effect(() => {
    if (!focused() || !props.onMove) return;
    cleanup(keymap.bind({
      left: () => move(-8, 0), right: () => move(8, 0), up: () => move(0, -8), down: () => move(0, 8),
      "shift+left": () => move(-1, 0), "shift+right": () => move(1, 0),
      "shift+up": () => move(0, -1), "shift+down": () => move(0, 1),
    }, { forFocus: true, when: "notEditing", repeat: true }));
  });
  return (
    <GlassSurface renderBackdrop={props.renderBackdrop} interactive tone={props.tone} settings={props.settings} material={props.material}
      fillOpacity={props.fillOpacity} blur={props.blur} class={props.class} classList={props.classList}
      testID={props.testID} style={[{ padding: 16, gap: 12 }, props.style, {
        transform: [{ translateX: props.position?.x ?? 0 }, { translateY: props.position?.y ?? 0 },
          { translateX: x }, { translateY: y }],
      }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View testID={props.testID && props.testID + "-grip"}
          class="focus-visible:outline-2 focus-visible:outline-ring rounded-lg"
          focusable={!!props.onMove} accessibilityLabel={props.title}
          accessibilityHint={props.onMove ? zh() ? "方向键移动面板" : "Move the panel with arrow keys" : undefined}
          onFocus={() => focused.set(true)} onBlur={() => focused.set(false)}
          style={{ flex: 1, minHeight: 32, justifyContent: "center" }}
          pan={props.onMove ? { x, y } : undefined}
          onPanEnd={event => {
            x.set(0); y.set(0);
            if (!event.cancelled) move(event.translation.x, event.translation.y);
          }}>
          <Text style={{ color: glass().ink, fontSize: 15, fontWeight: "600", numberOfLines: 1 }}>{props.title}</Text>
        </View>
        {props.actions}
        <GlassButton size="small" testID={props.testID && props.testID + "-toggle"} tone={props.tone}
          expanded={props.expanded} onPress={() => props.onExpandedChange(!props.expanded)}
          label={props.expanded ? zh() ? "收起" : "Collapse" : zh() ? "展开" : "Expand"} />
      </View>
      <View style={{ display: props.expanded ? "flex" : "none", width: "100%", gap: 10 }}>{props.children}</View>
    </GlassSurface>
  );
}

export interface GlassFanProps<T extends string = string> {
  items: readonly { key: T; label: string; color: string; artwork?: () => JSX.Element; disabled?: boolean }[];
  value: T;
  onValueChange(key: T): void;
  accessibilityLabel: string;
  testID?: string;
}

/** One tab stop, arrow/Home/End navigation, one tinted caption for the selected card. */
export function GlassFan<T extends string>(props: GlassFanProps<T>) {
  const theme = useTheme();
  const glass = useGlass({});
  const selected = () => props.items.find(item => item.key === props.value);
  return <View style={{ width: "100%", gap: 6 }}>
    <Tabs testID={props.testID} orientation="horizontal" accessibilityLabel={props.accessibilityLabel}
      style={{ flexDirection: "row", paddingHorizontal: 12, paddingTop: 18, height: 122 }}>
      <Each of={props.items} key={item => item.key}>{(read, index) => {
        const active = () => read().key === props.value;
        const offset = () => index() - (props.items.length - 1) / 2;
        return <Tab testID={props.testID && props.testID + "-" + read().key}
          accessibilityLabel={read().label} selected={active()} disabled={read().disabled}
          class="focus-visible:outline-2! focus-visible:outline-ring! disabled:opacity-50! active:opacity-80!"
          onPress={() => { if (!active() && !read().disabled) props.onValueChange(read().key); }}
          style={{ flex: 1, height: 94, marginHorizontal: -5, borderRadius: 14, borderWidth: active() ? 3 : 1,
            borderColor: active() ? theme.tokens.ring : "#ffffffbb", backgroundColor: read().color,
            zIndex: active() ? 2 : 1, overflow: "hidden", transitionProperty: "transform, border-color",
            transitionDuration: theme.motion === "normal" ? glass().settings.duration : 0,
            transform: [{ translateY: active() ? -9 : 6 }, { rotate: offset() * (active() ? 4 : 10) + "deg" },
              { scale: active() ? 1.05 : .94 }] }}>
          {read().artwork?.()}
        </Tab>;
      }}</Each>
    </Tabs>
    <GlassSurface material="solid" settings={{ tint: selected()?.color, radius: 14 }}
      style={{ paddingHorizontal: 14, paddingVertical: 8 }}>
      <Text style={{ color: theme.appearance === "highContrast" ? theme.tokens.text : "#ffffff", fontWeight: "600" }}>
        {selected()?.label ?? props.accessibilityLabel}
      </Text>
    </GlassSurface>
  </View>;
}
