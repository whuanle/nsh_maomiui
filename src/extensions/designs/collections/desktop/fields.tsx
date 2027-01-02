import { signal, Text, token, View } from "nsh";
import { Input, OtpInput, Slider } from "nsh/base";
import { MotionSwitch, MotionView } from "../../transitions";
import { caption, centered, dim, Glyph, Hit, ink, part, percent, row, tile, title, usePulse, useTween, type MotionControl } from "./motion";

export function TiltSlider(props: MotionControl<number>) {
  const tilt = useTween(() => (percent(props.value) - 50) * .12, 180);
  return <View style={{ width: 120, marginTop: 12, transform: [{ rotate: tilt }] }}>
    <Slider testID={props.testID} value={percent(props.value)} accessibilityLabel={props.label ?? "调节"}
      trackStyle={{ height: 36, justifyContent: "center" }}
      indicatorStyle={{ height: 5, borderRadius: 3, backgroundColor: tile() }}
      rangeStyle={{ backgroundColor: ink(), borderRadius: 3 }}
      thumbStyle={{ ...centered, width: 21, height: 21, borderRadius: 11, backgroundColor: ink(), boxShadow: "0 2px 6px #00000033" }}
      renderThumb={() => <View style={{ ...centered, position: "absolute", top: -27, width: 34, height: 21,
        backgroundColor: tile(), borderRadius: 7 }}>
        <Text style={{ ...title(), fontSize: 11 }}>{Math.round(props.value)}</Text>
      </View>} onChange={({ value }) => { if (typeof value === "number") props.onChange(value); }} />
  </View>;
}

export function PinDots(props: MotionControl<string> & { length?: number; onComplete?: (pin: string) => void }) {
  const n = () => Math.max(1, Math.floor(props.length ?? 4));
  const p = usePulse(() => props.value.length, 340);
  return <View style={{ ...centered, gap: 11 }}>
    <View style={{ transform: [{ scale: p.interpolate({ inputRange: [0, .4, 1], outputRange: [.93, 1.06, 1] }) }] }}>
      <OtpInput testID={props.testID} masked length={n()} value={props.value} accessibilityLabel={props.label ?? "数字密码"}
        onChange={({ value }) => props.onChange(value)} onComplete={({ value }) => props.onComplete?.(value)}
        groupStyle={{ ...row, gap: 9 }} cellClass="focus:border-ring!" cellStyle={{ ...centered, width: 18, height: 18,
          borderRadius: 9, borderWidth: 1.5, borderColor: dim(), color: ink(), fontSize: 17 }}
        caretStyle={{ width: 1, height: 9, backgroundColor: ink() }} />
    </View>
    <MotionSwitch value={Number(props.value.length === n())} preset="rise" appear={false}
      render={full => <Text style={caption()}>{full ? "输入完成" : props.label ?? "输入密码"}</Text>} />
  </View>;
}

const field = () => ({ ...row, width: 130, height: 36, borderRadius: 10, paddingLeft: 10, paddingRight: 4, backgroundColor: tile() });
const input = () => ({ flex: 1, minWidth: 0, height: 31, fontSize: 13, color: ink(), placeholderColor: dim(), caretColor: ink() });

export function RevealField(props: MotionControl<string> & { placeholder?: string }) {
  const shown = signal(false);
  return <View style={field()} focusWithinStyle={{ outlineWidth: 1, outlineColor: token("ring") }}>
    <Input style={input()} masked={!shown()} value={props.value} onChange={e => props.onChange(e.value)}
      testID={props.testID} accessibilityLabel={props.label ?? "密码"} placeholder={props.placeholder} autoCorrect={false} />
    <Hit size={30} label={shown() ? "隐藏密码" : "显示密码"} selected={shown()} testID={part(props.testID, "reveal")}
      run={() => shown.set(!shown())}>
      <MotionSwitch value={Number(shown())} preset="flipX" appear={false}
        render={visible => <Glyph name={visible ? "eye" : "hidden"} color={dim()} size={17} />} />
    </Hit>
  </View>;
}

export function ExpandingSearch(props: MotionControl<string> & { onSubmit?: (text: string) => void }) {
  const open = signal(false);
  const label = () => props.label ?? "搜索";
  return <If when={open()} else={<Hit size={44} filled label={label()} run={() => open.set(true)} testID={props.testID}>
    <Glyph name="search" size={22} />
  </Hit>}>
    <MotionView preset={{ scale: .65, translateX: 8 }} duration={280}>
      <View style={field()}>
        <Input style={input()} testID={part(props.testID, "input")} value={props.value} autoFocus accessibilityLabel={label()}
          placeholder={label()} onChange={e => props.onChange(e.value)} onSubmit={() => props.onSubmit?.(props.value)} />
        <Hit size={28} label="收起" run={() => open.set(false)} testID={part(props.testID, "close")}>
          <Glyph name="close" size={15} />
        </Hit>
      </View>
    </MotionView>
  </If>;
}

export function StrengthField(props: MotionControl<string> & { score: number; description: string }) {
  const p = useTween(() => percent(props.score), 380, 0);
  return <View style={{ gap: 8 }}>
    <RevealField value={props.value} label={props.label} onChange={props.onChange} testID={props.testID} />
    <View style={{ ...row, gap: 4 }} accessible accessibilityLabel={props.description}>
      {[0, 1, 2, 3].map(i => <View style={{ flex: 1, height: 4, backgroundColor: ink(), borderRadius: 2,
        opacity: p.sub(i * 25).interpolate({ inputRange: [0, 25], outputRange: [.16, 1] }) }} />)}
      <Text style={caption()}>{props.description}</Text>
    </View>
  </View>;
}

export function VolumeSlider(props: MotionControl<number>) {
  const last = signal(60);
  function set(n: number) {
    if (n > 0) last.set(n);
    props.onChange(n);
  }
  return <View style={{ ...row, gap: 6, width: 126 }}>
    <Hit label={props.value ? "静音" : "恢复音量"} size={30} run={() => set(props.value ? 0 : last())} testID={part(props.testID, "mute")}>
      <MotionSwitch value={Number(!!props.value)} preset="pop" appear={false}
        render={n => <Glyph name={n ? "sound" : "mute"} size={21} />} />
    </Hit>
    <View style={{ flex: 1 }}>
      <Slider accessibilityLabel={props.label ?? "音量"} testID={props.testID} value={percent(props.value)}
        trackStyle={{ height: 32, justifyContent: "center" }} indicatorStyle={{ height: 12, borderRadius: 6, backgroundColor: tile() }}
        rangeStyle={{ borderRadius: 6, backgroundColor: ink() }} thumbStyle={{ width: 12, height: 12, borderRadius: 6, backgroundColor: ink() }}
        onChange={({ value }) => { if (typeof value === "number") set(value); }} />
    </View>
  </View>;
}

export function QuantityStepper(props: MotionControl<number> & { min?: number; max?: number }) {
  return <View style={{ ...row, gap: 6, padding: 4, backgroundColor: tile(), borderRadius: 18 }}>
    {([-1, 1] as const).map(d => <View style={row}>
      <If when={d > 0}>
        <MotionSwitch value={props.value} appear={false} preset="rise" exitPreset={{ translateY: -12 }}
          style={{ overflow: "hidden", width: 42 }} render={n =>
            <Text style={{ ...title(), textAlign: "center", fontSize: 15 }}>{n}</Text>} />
      </If>
      <Hit label={d > 0 ? "增加" : "减少"} testID={part(props.testID, d > 0 ? "add" : "subtract")}
        size={28} disabled={props.value + d < (props.min ?? 0) || props.value + d > (props.max ?? Infinity)}
        run={() => props.onChange(props.value + d)}>
        <Glyph name={d > 0 ? "plus" : "minus"} size={17} />
      </Hit>
    </View>)}
  </View>;
}

export function StarRating(props: MotionControl<number>) {
  return <View role="radiogroup" style={row} accessibilityLabel={props.label ?? "评分"}>
    {[1, 2, 3, 4, 5].map(n => {
      const selected = () => n <= props.value;
      const p = usePulse(selected);
      return <Hit label={n + " 星"} size={26} selected={props.value === n} testID={part(props.testID, n)}
        run={() => props.onChange(n)}>
        <View style={{ transform: [{ scale: p.interpolate({ inputRange: [0, .4, 1], outputRange: [.65, 1.23, 1] }) },
          { rotate: p.mul(36).sub(36) }] }}>
          <Glyph name="star" fill={selected()} size={20} color={selected() ? ink() : dim()} />
        </View>
      </Hit>;
    })}
  </View>;
}

export function CheckTags(props: MotionControl<string[]> & { options: readonly string[] }) {
  return <View style={{ ...row, gap: 6, justifyContent: "center", flexWrap: "wrap", width: 134 }}>
    {props.options.map((tag, i) => {
      const selected = () => props.value.includes(tag);
      const p = useTween(() => Number(selected()), 260);
      return <Hit label={tag} selected={selected()} testID={part(props.testID, i)}
        run={() => props.onChange(selected() ? props.value.filter(v => v !== tag) : [...props.value, tag])}>
        <View style={{ ...row, ...centered, gap: 3, paddingHorizontal: 9, minWidth: 58, height: 26, borderRadius: 13,
          backgroundColor: selected() ? ink() : tile() }}>
          <If when={selected()}>
            <View style={{ transform: [{ scale: p }, { rotate: p.mul(80).sub(80) }] }}>
              <Glyph name="check" color={token("card")} size={12} />
            </View>
          </If>
          <Text style={{ ...title(), fontSize: 11, color: selected() ? token("card") : ink() }}>{tag}</Text>
        </View>
      </Hit>;
    })}
  </View>;
}
