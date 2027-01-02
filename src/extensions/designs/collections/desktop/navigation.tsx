import { Text, token, View, type JSX } from "nsh";
import { Button, Tab, Tabs } from "nsh/base";
import { MotionSwitch, MotionView } from "../../transitions";
import { caption, centered, dim, Glyph, Hit, ink, part, row, tile, title, useLoop, useTween, type MotionControl } from "./motion";

export function SlidingTabs(props: MotionControl<number> & { items: readonly string[]; pill?: boolean }) {
  const index = useTween(() => props.value, 330);
  const width = () => Math.max(40, 132 / Math.max(1, props.items.length));
  return <Tabs testID={props.testID} orientation="horizontal" accessibilityLabel={props.label}
    style={{ ...row, padding: 2, backgroundColor: props.pill ? tile() : undefined, borderRadius: 10 }}>
    <View accessibilityElementsHidden style={{ position: "absolute", pointerEvents: "none", left: props.pill ? 2 : 10,
      bottom: 2, width: width() - (props.pill ? 0 : 16), height: props.pill ? 30 : 3,
      backgroundColor: ink(), borderRadius: props.pill ? 8 : 2, transform: [{ translateX: index.mul(width()) }] }} />
    {props.items.map((text, i) => <Tab selected={i === props.value} onPress={() => props.onChange(i)}
      testID={part(props.testID, i)} class="focus-visible:outline-2! focus-visible:outline-ring!"
      style={{ ...centered, height: 30, width: width(), cursor: "pointer" }}>
      <Text style={{ ...title(), fontSize: 12, color: i === props.value ? props.pill ? token("card") : ink() : dim() }}>{text}</Text>
    </Tab>)}
  </Tabs>;
}

export function CompactAccordion(props: MotionControl<number> & { items: readonly { title: string; detail: string }[] }) {
  return <View style={{ gap: 3, width: 132 }}>
    {props.items.map((item, i) => {
      const open = () => props.value === i;
      const angle = useTween(() => open() ? 180 : 0);
      return <Button style={{ backgroundColor: tile(), borderRadius: 6, paddingHorizontal: 9, cursor: "pointer" }}
        class="focus-visible:outline-2! focus-visible:outline-ring!" expanded={open()} onPress={() => props.onChange(open() ? -1 : i)}
        testID={part(props.testID, i)} accessibilityLabel={item.title}>
        <View style={{ ...row, height: 22 }}>
          <Text style={{ ...title(), fontSize: 10.5, flex: 1 }}>{item.title}</Text>
          <View style={{ transform: [{ rotate: angle }] }}><Glyph name="down" size={11} color={dim()} /></View>
        </View>
        <If when={open()}>
          <MotionView preset={{ translateY: -7 }} duration={290}>
            <Text style={{ ...caption(), fontSize: 10, lineHeight: 14, paddingBottom: 6 }}>{item.detail}</Text>
          </MotionView>
        </If>
      </Button>;
    })}
  </View>;
}

export function StepTrack(props: MotionControl<number> & { items: readonly string[] }) {
  const p = useTween(() => props.value, 340);
  return <View style={row} testID={props.testID} role="group" accessibilityLabel={props.label}>
    {props.items.map((text, i) => <View style={row}>
      <If when={i > 0}>
        <View style={{ width: 12, height: 1.5, backgroundColor: ink(),
          opacity: p.sub(i - 1).interpolate({ inputRange: [0, 1], outputRange: [.22, 1] }) }} />
      </If>
      <Hit run={() => props.onChange(i)} label={text} selected={props.value === i} testID={part(props.testID, i)}>
        <View style={{ ...centered, borderRadius: 12, width: 22, height: 22, borderWidth: 1.4,
          borderColor: props.value >= i ? ink() : tile(), backgroundColor: props.value > i ? ink() : "transparent",
          transform: [{ scale: p.sub(i).interpolate({ inputRange: [-1, 0, 1], outputRange: [.93, 1.1, .93] }) }] }}>
          {props.value > i ? <Glyph name="check" size={13} color={token("card")} /> :
            <Text style={{ ...caption(), color: props.value === i ? ink() : dim() }}>{i + 1}</Text>}
        </View>
      </Hit>
    </View>)}
  </View>;
}

export function ScrollCue(props: { onPress: () => void; label?: string; active?: boolean; testID?: string }) {
  const p = useLoop(() => props.active !== false, 1650, .28);
  return <Hit run={props.onPress} label={props.label ?? "向下滚动"} testID={props.testID}>
    <View style={{ ...centered, gap: 5 }}>
      <View style={{ alignItems: "center", width: 29, height: 46, borderRadius: 16, borderColor: ink(), borderWidth: 2 }}>
        <View style={{ width: 4, height: 8, backgroundColor: ink(), borderRadius: 2, marginTop: 8,
          opacity: p.interpolate({ inputRange: [0, .18, .68, 1], outputRange: [0, 1, 1, 0] }),
          transform: [{ translateY: p.mul(17) }] }} />
      </View>
      <View style={{ transform: [{ translateY: p.mul(5) }] }}><Glyph name="down" size={15} color={dim()} /></View>
    </View>
  </Hit>;
}

export function FlipCard(props: MotionControl<boolean> & { front: JSX.Element; back: JSX.Element }) {
  return <Hit label={props.label ?? "翻面"} selected={props.value} run={() => props.onChange(!props.value)} testID={props.testID}>
    <MotionSwitch value={Number(props.value)} preset="flipY" duration={330} mode="out-in" appear={false}
      render={back => back ? props.back : props.front} />
  </Hit>;
}

export function FlipCalendar(props: MotionControl<number>) {
  function move(step: number) {
    const date = new Date(props.value);
    date.setDate(date.getDate() + step);
    props.onChange(date.getTime());
  }
  return <View style={{ ...row, gap: 5 }}>
    <Hit size={24} label="前一天" run={() => move(-1)} testID={part(props.testID, "prev")}><Glyph name="left" size={14} color={dim()} /></Hit>
    <Hit label={props.label ?? new Date(props.value).toLocaleDateString()} run={() => move(1)} testID={props.testID}>
      <View style={{ ...centered, gap: 4 }}>
        <Text style={caption()}>{new Date(props.value).getMonth() + 1 + " 月"}</Text>
        <MotionSwitch value={props.value} preset="flipX" duration={350} appear={false} render={stamp =>
          <View style={{ ...centered, borderRadius: 9, width: 59, height: 58, backgroundColor: tile(), boxShadow: "0 3px 6px #00000022" }}>
            <Text style={{ ...title(), fontSize: 31, fontWeight: "700" }}>{new Date(stamp).getDate()}</Text>
            <View style={{ position: "absolute", width: "100%", height: 1, backgroundColor: token("card"), opacity: .8 }} />
          </View>} />
      </View>
    </Hit>
    <Hit size={24} label="后一天" run={() => move(1)} testID={part(props.testID, "next")}><Glyph name="right" size={14} color={dim()} /></Hit>
  </View>;
}

export function PageStepper(props: MotionControl<number> & { total: number }) {
  return <View style={{ ...row, gap: 7 }}>
    <Hit label="上一页" run={() => props.onChange(props.value - 1)} disabled={props.value <= 1}
      testID={part(props.testID, "prev")} size={32} filled><Glyph name="left" size={16} /></Hit>
    <View style={{ ...row, gap: 4 }}>
      <MotionSwitch value={props.value} preset="rise" exitPreset={{ translateY: -12 }} appear={false}
        style={{ overflow: "hidden" }} render={page => <Text style={{ ...title(), fontSize: 15 }}>{page}</Text>} />
      <Text style={caption()}>{" / " + props.total}</Text>
    </View>
    <Hit label="下一页" run={() => props.onChange(props.value + 1)} disabled={props.value >= props.total}
      testID={part(props.testID, "next")} size={32} filled><Glyph name="right" size={16} /></Hit>
  </View>;
}

export function SlideDeck(props: MotionControl<number> & { items: readonly string[] }) {
  return <View style={{ ...centered, gap: 10, width: 124, overflow: "hidden" }}>
    <Hit testID={props.testID} label={props.label ?? "下一张"} disabled={props.items.length < 2}
      run={() => props.onChange((props.value + 1) % props.items.length)}>
      <MotionSwitch value={props.value} preset={{ translateX: 100 }} duration={360} appear={false}
        render={i => <View style={{ ...centered, width: 118, height: 56, borderRadius: 10, backgroundColor: tile() }}>
          <Text style={{ ...title(), fontSize: 15 }}>{props.items[i]}</Text>
        </View>} />
    </Hit>
    <View style={{ ...row, gap: 6 }}>
      {props.items.map((label, i) => <Hit label={label} selected={i === props.value}
        run={() => props.onChange(i)} testID={part(props.testID, i)}>
        <View style={{ width: props.value === i ? 17 : 6, height: 6, borderRadius: 3,
          backgroundColor: props.value === i ? ink() : dim() }} />
      </Hit>)}
    </View>
  </View>;
}
