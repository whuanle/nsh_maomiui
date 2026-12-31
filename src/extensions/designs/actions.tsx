import { Canvas, createAnimatedValue, effect, lifecycle, signal, Text, token, untracked, View } from "nsh";
import {
  Button, defineStyledComponent, useI18n, usePageActive, useTheme, type ButtonProps,
} from "maomi-ui";
import { useCopy, useLike, type CopyOptions, type CopyStatus, type LikeOptions } from "./behavior";
import { useDesign, type ReactionEffect } from "./design";

type ActionProps = Pick<ButtonProps, "class" | "classList" | "labelClass" | "color" | "variant" |
  "size" | "disabled" | "testID" | "accessibilityLabel" | "tooltip">;

export interface LikeButtonProps extends ActionProps, LikeOptions {
  label?: string;
  effect?: ReactionEffect;
  failureLabel?: string;
}

export interface FavoriteButtonProps extends Omit<LikeButtonProps, "liked" | "defaultLiked" | "count"> {
  selected?: boolean;
  defaultSelected?: boolean;
}

function Reaction(props: LikeButtonProps, kind: "like" | "favorite") {
  const state = useLike(props);
  const theme = useTheme();
  const active = usePageActive();
  const design = useDesign();
  const i18n = useI18n();
  const zh = () => i18n.locale().startsWith("zh");
  const action = () => kind === "like" ? (zh() ? "点赞" : "Like") : (zh() ? "收藏" : "Favorite");
  const label = () => state.failed() ? props.failureLabel ?? (zh() ? "重试" : "Retry")
    : props.label ?? (props.count === undefined ? action() : String(state.count()));
  const accessible = () => label() === action() ? action() : action() + " " + label();
  const phase = createAnimatedValue(1);
  const scale = phase.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [0.82, 1.28, 0.94, 1] });
  const burst = signal(false);
  let previous = untracked(state.liked);
  effect(() => {
    const selected = state.liked();
    const motion = props.effect ?? design().reaction ?? "burst";
    const play = selected && !previous && motion !== "none" && active()
      && theme.motion === "normal" && lifecycle() !== "background";
    previous = selected;
    burst.set(play && motion === "burst");
    if (!play) {
      phase.set(1);
      return;
    }
    phase.set(0);
    let live = true;
    void phase.timing(1, { duration: 440, easing: "easeOut" }).then(() => {
      if (live) burst.set(false);
    });
    return () => { live = false; phase.set(1); };
  });
  const icon = () => design().reactionIcon?.(kind, state.liked()) ??
    <Text accessibilityElementsHidden style={{ fontSize: 17, color: state.liked()
      ? theme.appearance === "highContrast" ? token("foreground") : design().accent ?? token("primary")
      : token("foreground") }}>
      {kind === "like" ? state.liked() ? "♥" : "♡" : state.liked() ? "★" : "☆"}
    </Text>;
  return (
    <Button class={props.class} classList={props.classList} labelClass={props.labelClass} testID={props.testID}
      size={props.size} tooltip={props.tooltip} label={label()} disabled={props.disabled || state.busy()}
      selected={state.liked()} onPress={state.toggle} accessibilityLabel={props.accessibilityLabel ?? accessible()}
      variant={props.variant ?? design().buttonVariant ?? "outlined"} color={props.color ?? design().buttonColor}
      iconStart={
        <View style={{ width: 18, height: 18, alignItems: "center", justifyContent: "center" }}>
          <View style={{ transform: [{ scale }] }}>{icon()}</View>
          <If when={burst()}>
            <Canvas accessibilityElementsHidden style={{ position: "absolute", width: 52, height: 52, pointerEvents: "none" }}
              draw={cx => {
                cx.translate(26, 26);
                cx.fillStyle = design().accent ?? token("primary");
                cx.globalAlpha = phase.interpolate({ inputRange: [0, 0.28, 1], outputRange: [0, 1, 0] });
                for (let i = 0; i < 8; i++) {
                  cx.rotate(Math.PI / 4);
                  cx.beginPath();
                  cx.arc(phase.mul(i % 2 ? 12 : 17).add(7), 0, i % 2 ? 1.4 : 2, 0, Math.PI * 2);
                  cx.fill();
                }
              }} />
          </If>
        </View>
      } />
  );
}

export const LikeButton = /* @__PURE__ */ defineStyledComponent<LikeButtonProps>("designs.LikeButton", ["labelClass"],
  props => Reaction(props, "like"));

export const FavoriteButton = /* @__PURE__ */ defineStyledComponent<FavoriteButtonProps>("designs.FavoriteButton", ["labelClass"],
  props => Reaction(Object.create(props, {
    liked: { get: () => props.selected },
    defaultLiked: { get: () => props.defaultSelected },
  }), "favorite"));

export interface CopyButtonProps extends ActionProps, CopyOptions {
  labels?: Partial<Record<CopyStatus, string>>;
}

export const CopyButton = /* @__PURE__ */ defineStyledComponent<CopyButtonProps>("designs.CopyButton", ["labelClass"], props => {
  const { status, copy } = useCopy(props);
  const design = useDesign();
  const i18n = useI18n();
  const label = () => props.labels?.[status()] ?? (i18n.locale().startsWith("zh")
    ? { idle: "复制", pending: "复制中", copied: "已复制", requested: "已请求复制", failed: "复制失败，重试" }
    : { idle: "Copy", pending: "Copying", copied: "Copied", requested: "Copy requested", failed: "Retry copy" })[status()];
  return (
    <Button class={props.class} classList={props.classList} labelClass={props.labelClass} testID={props.testID}
      variant={props.variant ?? design().buttonVariant ?? "outlined"} size={props.size} tooltip={props.tooltip}
      color={status() === "failed" ? "danger" : props.color ?? design().buttonColor}
      disabled={props.disabled || status() === "pending"} label={label()} onPress={copy}
      accessibilityLabel={props.accessibilityLabel ?? label()}
      iconStart={<Text accessibilityElementsHidden style={{ fontSize: 15, color: design().ink ?? token("foreground") }}>
        {status() === "copied" ? "✓" : status() === "failed" ? "!" : "⧉"}
      </Text>} />
  );
});
