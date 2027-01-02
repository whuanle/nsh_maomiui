import { Canvas, cleanup, signal, Text, token, View } from "nsh";
import { DragDropProvider, Draggable, DropZone } from "maomi-ui";
import { useCopy, useLike, type CopyOptions, type LikeOptions } from "../../behavior";
import { MotionSwitch } from "../../transitions";
import { Loader } from "../../indicators";
import { caption, centered, dim, Glyph, Hit, ink, part, row, tile, title, usePulse, useTween, type MotionControl } from "./motion";

export interface BurstReactionProps extends LikeOptions {
  variant: "heart" | "star" | "bookmark";
  label: string;
  color?: string;
  testID?: string;
}

export function BurstReaction(props: BurstReactionProps) {
  const model = useLike(props);
  const phase = usePulse(model.liked, 580);
  const scale = phase.interpolate({ inputRange: [0, .4, .7, 1], outputRange: [.65, 1.25, .94, 1] });
  return <Hit label={props.label} selected={model.liked()} disabled={model.busy()} run={model.toggle} testID={props.testID}>
    <View style={{ ...centered, gap: 6 }}>
      <View style={{ ...centered, width: 56, height: 56, borderRadius: 28,
        backgroundColor: props.variant === "heart" ? tile() : "transparent" }}>
        <View style={{ transform: [{ scale }] }}>
          <Glyph name={props.variant} fill={model.liked()} color={model.liked() ? props.color : undefined}
            size={props.variant === "heart" ? 24 : 32} />
        </View>
        <Canvas style={{ position: "absolute", width: 92, height: 92, pointerEvents: "none" }} accessibilityElementsHidden
          draw={cx => {
            cx.translate(46, 46);
            cx.fillStyle = props.color ?? ink();
            cx.globalAlpha = phase.interpolate({ inputRange: [0, .34, 1], outputRange: [0, 1, 0] });
            for (let i = 0; i < 12; i++) {
              cx.rotate(Math.PI / 6);
              cx.beginPath();
              cx.arc(phase.mul(i % 2 ? 22 : 29).add(13), 0, i % 2 ? 1.7 : 2.4, 0, Math.PI * 2);
              cx.fill();
            }
          }} />
      </View>
      <If when={props.count !== undefined}>
        <MotionSwitch value={model.count()} preset="rise" exitPreset={{ translateY: -10 }} appear={false}
          render={n => <Text style={{ ...caption(), color: ink(), fontSize: 12 }}>{n}</Text>} />
      </If>
      <If when={model.failed()}><Text role="alert" style={caption()}>请重试</Text></If>
    </View>
  </Hit>;
}

export function CartButton(props: { count: number; onAdd: () => void; label?: string; testID?: string }) {
  const progress = usePulse(() => props.count, 630);
  const y = progress.interpolate({ inputRange: [0, .46, 1], outputRange: [0, -26, 0] });
  const scale = progress.interpolate({ inputRange: [0, .7, .87, 1], outputRange: [1, 1, 1.2, 1] });
  return <Hit label={(props.label ?? "加入购物车") + " · " + props.count} run={props.onAdd} testID={props.testID}>
    <View style={{ ...row, gap: 44, padding: 6 }}>
      <View style={{ ...centered, width: 32, height: 32, borderRadius: 9, backgroundColor: ink() }}>
        <Glyph name="plus" color={token("card")} size={19} />
      </View>
      <View style={{ position: "absolute", left: 16, width: 12, height: 12, borderRadius: 6, backgroundColor: ink(),
        opacity: progress.interpolate({ inputRange: [0, .1, .84, 1], outputRange: [0, 1, 1, 0] }),
        transform: [{ translateX: progress.mul(78) }, { translateY: y }] }} />
      <View style={{ ...centered, width: 40, height: 40, borderRadius: 11, backgroundColor: tile(), transform: [{ scale }] }}>
        <Glyph name="bag" size={21} />
        <View style={{ ...centered, position: "absolute", right: -6, top: -6, borderRadius: 10, minWidth: 18,
          paddingHorizontal: 4, height: 18, backgroundColor: ink() }}>
          <Text style={{ ...title(), fontSize: 10, color: token("card") }}>{props.count > 99 ? "99+" : props.count}</Text>
        </View>
      </View>
    </View>
  </Hit>;
}

export function ThemeSwitch(props: MotionControl<boolean>) {
  const p = useTween(() => Number(props.value));
  return <Hit label={props.label ?? "夜间模式"} testID={props.testID} selected={props.value} run={() => props.onChange(!props.value)}>
    <View style={{ justifyContent: "center", width: 92, height: 44, paddingHorizontal: 4, borderRadius: 22,
      backgroundColor: p.interpolate({ inputRange: [0, 1], outputRange: ["#b7b9bf", "#373947"] }) }}>
      <View style={{ ...centered, width: 36, height: 36, borderRadius: 18, backgroundColor: "#fafafa",
        boxShadow: "0 2px 5px #00000033", transform: [{ translateX: p.mul(48) }, { rotate: p.mul(180) }] }}>
        <View style={{ transform: [{ rotate: props.value ? "180deg" : "0deg" }] }}>
          <Glyph name={props.value ? "moon" : "sun"} color="#23242a" size={21} />
        </View>
      </View>
    </View>
  </Hit>;
}

export function LockSwitch(props: MotionControl<boolean>) {
  const p = useTween(() => Number(!props.value), 350);
  const label = () => props.value ? "已锁定" : "已解锁";
  return <Hit testID={props.testID} selected={props.value} label={props.label ?? label()} run={() => props.onChange(!props.value)}>
    <View style={{ ...centered, gap: 8 }}>
      <View style={{ ...centered, height: 54 }}>
        <View style={{ width: 26, height: 31, borderWidth: 5, borderRadius: 14, borderColor: ink(), marginBottom: -12,
          transform: [{ translateY: p.mul(-9) }, { translateX: p.mul(10) }, { rotate: p.mul(18) }] }} />
        <View style={{ ...centered, width: 40, height: 31, borderRadius: 7, backgroundColor: ink() }}>
          <View style={{ backgroundColor: token("card"), width: 7, height: 7, borderRadius: 4 }} />
          <View style={{ backgroundColor: token("card"), width: 3, height: 6, marginTop: -1 }} />
        </View>
      </View>
      <Text style={caption()}>{label()}</Text>
    </View>
  </Hit>;
}

export function CopyFeedback(props: CopyOptions & { label?: string; testID?: string }) {
  const model = useCopy(props);
  const label = () => ({ idle: props.label ?? "复制", pending: "复制中", copied: "已复制", requested: "已请求复制", failed: "重试" })[model.status()];
  return <Hit run={model.copy} label={label()} testID={props.testID} disabled={model.status() === "pending"}>
    <View style={{ ...row, backgroundColor: tile(), paddingHorizontal: 14, height: 36, borderRadius: 9, gap: 7 }}>
      <MotionSwitch value={model.status()} preset="spin" appear={false}
        render={key => <Glyph name={key === "copied" ? "check" : key === "failed" ? "close" : "copy"} size={15} />} />
      <Text accessibilityLiveRegion="polite" style={title()}>{label()}</Text>
    </View>
  </Hit>;
}

/** The parent decides whether to remove a record or restore it. No file access. */
export function DiscardTarget(props: MotionControl<boolean>) {
  const p = useTween(() => Number(props.value), 460);
  const toggle = () => props.onChange(!props.value);
  return <DragDropProvider>
    <View style={{ ...row, gap: 24 }}>
      <Draggable type="record" value="item" label={props.label ?? "移动条目"} disabled={props.value} testID={part(props.testID, "item")}>
        <View style={{ ...centered, width: 34, height: 40, borderRadius: 7, backgroundColor: tile(),
          opacity: p.interpolate({ inputRange: [.5, 1], outputRange: [1, 0] }),
          transform: [{ translateX: p.mul(72) }, { translateY: p.interpolate({ inputRange: [0, .55, 1], outputRange: [-12, -24, 4] }) },
            { scale: p.mul(-.7).add(1) }, { rotate: p.mul(30) }] }}>
          <Glyph name="file" size={18} />
        </View>
      </Draggable>
      <DropZone id="discard" label="移入回收站" accept="record" overClass="bg-accent rounded-lg" onDrop={() => props.onChange(true)}>
        <Hit label={props.value ? "撤销移除" : "移除"} run={toggle} testID={props.testID}>
          <MotionSwitch preset="tilt" value={Number(props.value)} appear={false}
            render={gone => <View style={{ ...centered, width: 48, height: 50, gap: 3 }}>
              <Glyph name={gone ? "undo" : "trash"} size={gone ? 20 : 37} />
              <If when={!!gone}><Text style={caption()}>撤销</Text></If>
            </View>} />
        </Hit>
      </DropZone>
    </View>
  </DragDropProvider>;
}

export function AnimatedSubmit(props: { label: string; run: () => Promise<void>; testID?: string }) {
  const state = signal<"idle" | "busy" | "done" | "error">("idle");
  const label = () => ({ idle: props.label, busy: "提交中", done: "已提交", error: "重试" })[state()];
  let alive = true;
  let timer: number | undefined;
  cleanup(() => { alive = false; clearTimeout(timer); });
  async function submit() {
    if (state() === "busy" || state() === "done") return;
    state.set("busy");
    try {
      await props.run();
      if (!alive) return;
      state.set("done");
      timer = setTimeout(() => state.set("idle"), 1600);
    } catch { if (alive) state.set("error"); }
  }
  return <Hit label={label()} run={submit} disabled={state() === "busy"} testID={props.testID}>
    <View style={{ ...centered, width: 104, height: 38, borderRadius: 11, backgroundColor: ink() }}>
      <MotionSwitch value={state()} preset="pop" appear={false} render={s => <View style={{ ...row, gap: 6 }}>
        {s === "busy" ? <Loader size={16} color={token("card")} /> :
          s === "done" ? <Glyph name="check" color={token("card")} size={15} /> : null}
        <Text style={{ ...title(), color: token("card") }}>{s === "busy" ? "提交中" : s === "done" ? "已提交" : s === "error" ? "重试" : props.label}</Text>
      </View>} />
    </View>
  </Hit>;
}

export function PlayToggle(props: MotionControl<boolean>) {
  return <Hit run={() => props.onChange(!props.value)} label={props.label ?? (props.value ? "暂停" : "播放")}
    selected={props.value} size={56} filled testID={props.testID}>
    <MotionSwitch value={Number(props.value)} preset="spin" appear={false}
      render={active => <Glyph name={active ? "pause" : "play"} size={23} fill />} />
  </Hit>;
}

export function UndoAction(props: MotionControl<boolean> & { action: string; undo: string }) {
  return <Hit run={() => props.onChange(!props.value)} label={props.value ? props.undo : props.action} testID={props.testID}>
    <MotionSwitch value={Number(props.value)} preset="flipX" appear={false} render={on =>
      <View style={{ ...row, gap: 8, backgroundColor: tile(), borderRadius: 10, padding: 11 }}>
        <Glyph name={on ? "undo" : "trash"} size={16} color={on ? ink() : dim()} />
        <Text style={title()}>{on ? props.undo : props.action}</Text>
      </View>} />
  </Hit>;
}
