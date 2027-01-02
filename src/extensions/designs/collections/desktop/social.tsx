import { effect, signal, Text, token, View } from "nsh";
import { TypingIndicator } from "../../indicators";
import { MotionSwitch, MotionView } from "../../transitions";
import { useDesktopMotionActive } from "./actions";
import { caption, centered, dim, Glyph, Hit, ink, row, tile, title, useLoop, useTween, type MotionControl } from "./motion";

export function ChatTyping(props: { message: string; active?: boolean; label?: string; testID?: string }) {
  return <View style={{ width: 132, gap: 9 }} testID={props.testID}>
    <MotionSwitch value={props.message} preset={{ scale: .9, translateY: 8 }} render={message =>
      <View style={{ alignSelf: "flex-end", paddingHorizontal: 11, paddingVertical: 7, backgroundColor: ink(),
        borderRadius: 13, borderBottomRightRadius: 3 }}>
        <Text style={{ ...title(), fontSize: 11, color: token("card") }}>{message}</Text>
      </View>} />
    <View style={{ alignSelf: "flex-start", backgroundColor: tile(), paddingHorizontal: 10, paddingVertical: 6,
      borderRadius: 13, borderBottomLeftRadius: 3 }}>
      <TypingIndicator active={props.active} size={14} color={ink()} label={props.label} />
    </View>
  </View>;
}

export function NoticeStack(props: MotionControl<number> & { messages: readonly string[] }) {
  const message = (i: number) => props.messages[i] ?? "";
  return <Hit testID={props.testID} label={props.label ?? message(props.value)} disabled={props.messages.length < 2}
    run={() => props.onChange((props.value + 1) % props.messages.length)}>
    <View style={{ ...centered, height: 60 }}>
      {[2, 1].map(i => <If when={props.messages.length > i}>
        <View style={{ position: "absolute", width: 128 - i * 14, height: 32, top: 9 + 7 * i, borderRadius: 9,
          backgroundColor: dim(), opacity: .35 - .09 * i }} />
      </If>)}
      <MotionSwitch value={props.value} preset={{ scale: .9, translateY: 10 }} exitPreset={{ translateY: -20 }} duration={320}
        render={i => <View style={{ ...row, width: 128, gap: 7, padding: 7, height: 37, borderRadius: 10,
          boxShadow: "0 2px 6px #00000025", backgroundColor: tile() }}>
          <View style={{ ...centered, backgroundColor: ink(), width: 21, height: 21, borderRadius: 6 }}>
            <Glyph name="bell" size={14} color={token("card")} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ ...title(), numberOfLines: 1, fontSize: 11 }}>{message(i)}</Text>
            <View style={{ width: 51, height: 2, backgroundColor: dim(), opacity: .62, borderRadius: 1 }} />
          </View>
        </View>} />
    </View>
  </Hit>;
}

export function DecodeText(props: { text: string; active?: boolean; testID?: string }) {
  const available = useDesktopMotionActive();
  const text = signal(props.text);
  const replay = signal(0);
  effect(() => {
    replay();
    const word = props.text;
    const chars = Array.from(word);
    if (!available() || props.active === false) { text.set(word); return; }
    let i = 0;
    const timer = setInterval(() => {
      const end = ++i;
      text.set(chars.map((ch, j) => j < end ? ch : String.fromCharCode(65 + (i * 11 + j * 7) % 26)).join(""));
      if (i >= chars.length) clearInterval(timer);
    }, Math.max(30, Math.min(145, 1450 / Math.max(1, chars.length))));
    return () => clearInterval(timer);
  });
  return <Hit label={props.text} testID={props.testID} run={() => replay.update(n => n + 1)}>
    <View style={{ ...row, gap: 4 }} accessibilityElementsHidden>
      <Text style={{ ...title(), fontSize: 20, letterSpacing: 1 }}>{text()}</Text>
      <View style={{ width: 2, height: 21, backgroundColor: ink() }} />
    </View>
  </Hit>;
}

export function AvatarStack(props: { names: readonly string[]; total?: number; label?: string; testID?: string }) {
  const expanded = signal(false);
  const spread = useTween(() => Number(expanded()), 320);
  const total = () => Math.max(props.names.length, props.total ?? 0);
  const more = () => total() - Math.min(3, props.names.length);
  return <Hit label={props.label ?? props.names.join("、")} testID={props.testID}
    selected={expanded()} run={() => expanded.set(!expanded())}>
    <View style={{ ...centered, gap: 8 }}>
      <View style={row}>
        {props.names.slice(0, 3).map((name, i) => <View style={{ ...centered, borderWidth: 2, borderColor: token("card"),
          marginLeft: i ? -9 : 0, width: 34, height: 34, borderRadius: 17,
          backgroundColor: [ink(), dim(), tile()][i], transform: [{ translateX: spread.mul((i - 1.5) * 9) }] }}>
          <Text style={{ ...title(), color: i < 2 ? token("card") : ink() }}>{Array.from(name)[0]}</Text>
        </View>)}
        <If when={more() > 0}>
          <View style={{ ...centered, marginLeft: -9, borderWidth: 2, borderColor: token("card"), backgroundColor: tile(),
            height: 34, minWidth: 34, borderRadius: 17, transform: [{ translateX: spread.mul(13.5) }] }}>
            <Text style={title()}>{"+" + more()}</Text>
          </View>
        </If>
      </View>
      <Text style={caption()}>{props.label ?? total() + " 人正在查看"}</Text>
    </View>
  </Hit>;
}

export function InboxBadge(props: { count: number; onPress: () => void; testID?: string; label?: string }) {
  return <Hit label={(props.label ?? "未读消息") + " " + props.count} run={props.onPress} testID={props.testID} size={54} filled>
    <Glyph name="bell" size={25} />
    <MotionView visible={props.count > 0} preset="pop" style={{ position: "absolute", top: -5, right: -5 }}>
      <MotionSwitch value={props.count} preset="rise" render={n =>
        <View style={{ ...centered, height: 22, minWidth: 22, paddingHorizontal: 5, borderRadius: 12, backgroundColor: ink() }}>
          <Text style={{ ...title(), color: token("card") }}>{n > 99 ? "99+" : n}</Text>
        </View>} />
    </MotionView>
  </Hit>;
}

export function Presence(props: { online: boolean; label: string; active?: boolean; testID?: string }) {
  const phase = useLoop(() => props.online && props.active !== false, 1550);
  return <View style={{ ...row, gap: 9, backgroundColor: tile(), paddingHorizontal: 14, height: 36, borderRadius: 18 }}
    testID={props.testID} role="status">
    <View style={{ ...centered }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: props.online ? ink() : dim() }} />
      <If when={props.online}>
        <View style={{ position: "absolute", width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: ink(),
          transform: [{ scale: phase.mul(1.3).add(1) }], opacity: phase.mul(-1).add(1) }} />
      </If>
    </View>
    <Text style={title()}>{props.label}</Text>
  </View>;
}

/** An absolute deadline keeps the display correct after a suspended window resumes. */
export function Countdown(props: { until: number; active?: boolean; label?: string; testID?: string }) {
  const remaining = () => Math.max(0, Math.ceil((props.until - Date.now()) / 1000));
  const seconds = signal(remaining());
  effect(() => {
    const end = props.until;
    if (props.active === false) return;
    let timer: number | undefined;
    function update() {
      const left = Math.max(0, end - Date.now());
      seconds.set(Math.ceil(left / 1000));
      if (left > 0) timer = setTimeout(update, (left - 1) % 1000 + 1);
    }
    update();
    return () => clearTimeout(timer);
  });
  const digits = (n: number) => String(n).padStart(2, "0");
  return <View style={{ ...row, gap: 5 }} role="timer" testID={props.testID} accessibilityLabel={props.label}>
    {[60, 1].map(divisor => <View style={{ ...row, gap: 5 }}>
      <If when={divisor === 1}><Text style={{ ...title(), fontSize: 22 }}>:</Text></If>
      <MotionSwitch value={divisor === 1 ? seconds() % 60 : Math.floor(seconds() / 60)} preset="flipX" appear={false}
        render={n => <View style={{ ...centered, backgroundColor: tile(), width: 46, height: 50, borderRadius: 10 }}>
          <Text style={{ ...title(), fontSize: 22, fontVariant: "tabular-nums" }}>{digits(n)}</Text>
        </View>} />
    </View>)}
  </View>;
}
