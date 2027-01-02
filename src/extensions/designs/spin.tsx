import { computed, effect, signal, Text, token, untracked, View, type JSX } from "nsh";
import { defineStyledComponent, useI18n } from "maomi-ui";
import { Loader, ProgressRing, type LoaderProps } from "./indicators";

export interface SpinProps extends Omit<LoaderProps, "size"> {
  /** Controls visibility. Use active={false} to pause motion without hiding the indicator. */
  spinning?: boolean;
  /** Wait this many milliseconds before showing the indicator. */
  delay?: number;
  size?: "small" | "default" | "large" | number;
  /** A known percentage replaces the indefinite animation. */
  percent?: number | "auto";
  tip?: string;
  /** Display the tip next to the indicator instead of below it. */
  inline?: boolean;
  /** Keep the content mounted and dim it while the indicator is visible. */
  children?: JSX.Element;
}

const sizes = { small: 18, default: 32, large: 52 };

export const Spin = /* @__PURE__ */ defineStyledComponent<SpinProps>("designs.Spin", [], props => {
  const i18n = useI18n();
  const dimension = () => {
    const size = props.size ?? "default";
    return typeof size === "number" ? Number.isFinite(size) ? Math.max(8, size) : sizes.default : sizes[size];
  };
  const label = () => props.label ?? props.tip ?? (i18n.locale().startsWith("zh") ? "加载中" : "Loading");
  const known = () => typeof props.percent === "number" && Number.isFinite(props.percent);
  const delay = computed(() => props.spinning === false ? null :
    props.delay && Number.isFinite(props.delay) ? Math.max(0, props.delay) : 0);
  const visible = signal(false);
  effect(() => {
    const ms = delay();
    if (ms === null || ms === 0) { visible.set(ms === 0); return; }
    if (untracked(visible)) return;
    const timer = setTimeout(() => visible.set(true), ms);
    return () => clearTimeout(timer);
  });

  // Checking the slot, not reading it twice, preserves the state of the wrapped content.
  const wrapped = "children" in props;
  return <View class={props.class} classList={props.classList} testID={props.testID}
    accessibilityState={{ busy: visible() }}>
    {wrapped && <View accessibilityElementsHidden={visible()}
      style={{ opacity: visible() ? .23 : 1, pointerEvents: visible() ? "none" : "auto" }}>
      {props.children}
    </View>}
    <If when={visible()}>
      <View testID={props.testID ? props.testID + "-indicator" : undefined}
        style={{ ...(wrapped ? { position: "absolute" as const, top: 0, bottom: 0, left: 0, right: 0 } : {}),
          alignItems: "center", justifyContent: "center", gap: props.inline ? 8 : 5,
          flexDirection: props.inline ? "row" : "column" }}>
        <If when={known()} else={
          <Loader variant={props.variant ?? "dots"} color={props.color} size={dimension()} speed={props.speed}
            active={props.active} label={label()} />
        }>
          <ProgressRing value={Number(props.percent)} size={dimension()} segments={1}
            label={label()} color={props.color} animated={props.active !== false} showPercent={dimension() >= 32} />
        </If>
        <If when={!!props.tip}>
          <Text accessibilityElementsHidden style={{ fontSize: 12, fontWeight: "500", color: token("foreground") }}>
            {props.tip}
          </Text>
        </If>
      </View>
    </If>
  </View>;
});
