import { Canvas, createAnimatedValue, effect, Text, token, View } from "nsh";
import { Svg } from "maomi-ui";
import { MotionSwitch } from "../../transitions";
import { useDesktopMotionActive } from "./actions";
import { caption, centered, dim, Glyph, Hit, ink, percent, row, tile, title, useLoop, usePulse, useTween, type MotionControl } from "./motion";

const tau = Math.PI * 2;

export interface ReadingProps {
  /** Percentage. No network, device or permission access. */
  value: number;
  label?: string;
  testID?: string;
}

export function SegmentedRing(props: ReadingProps & { segments?: number; size?: number }) {
  const progress = useTween(() => percent(props.value), 700, 0);
  const size = () => Math.max(32, props.size ?? 78);
  return <View style={{ ...centered, width: size(), height: size() }} testID={props.testID} role="progressbar"
    accessibilityLabel={props.label} accessibilityValue={{ min: 0, max: 100, now: percent(props.value) }}>
    <Canvas accessibilityElementsHidden style={{ width: size(), height: size(), position: "absolute" }}
      draw={(cx, { width }) => {
        const n = Math.max(3, Math.min(96, Math.round(props.segments ?? 16)));
        cx.translate(width / 2, width / 2);
        cx.rotate(-Math.PI / 2);
        cx.lineWidth = width * .103;
        cx.strokeStyle = ink();
        for (let i = 0; i < n; i++) {
          cx.globalAlpha = progress.mul(n / 100).sub(i).interpolate({ inputRange: [0, 1], outputRange: [.13, 1] });
          cx.beginPath();
          cx.arc(0, 0, width * .431, .09 * tau / n, .91 * tau / n);
          cx.stroke();
          cx.rotate(tau / n);
        }
      }} />
    <Text style={{ ...title(), fontSize: size() * .19 }}>{Math.round(percent(props.value)) + "%"}</Text>
  </View>;
}

export function BatteryLevel(props: ReadingProps & { charging?: boolean; active?: boolean }) {
  const level = useTween(() => percent(props.value), 620, 0);
  const p = useLoop(() => !!props.charging && props.active !== false, 1900);
  return <View testID={props.testID} style={{ ...centered, gap: 7 }} role="progressbar"
    accessibilityLabel={props.label ?? "电量"} accessibilityValue={{ min: 0, max: 100, now: percent(props.value) }}>
    <View style={{ ...centered }}>
      <Canvas style={{ width: 86, height: 38 }} accessibilityElementsHidden draw={cx => {
        cx.lineWidth = 2.4;
        cx.strokeStyle = cx.fillStyle = ink();
        cx.beginPath(); cx.roundRect(2, 3, 74, 32, 7); cx.stroke();
        cx.beginPath(); cx.roundRect(80, 13, 4, 12, 2); cx.fill();
        cx.globalAlpha = props.charging ? .42 : .93;
        cx.beginPath(); cx.roundRect(6, 7, level.mul(.66), 24, 3); cx.fill();
      }} />
      <If when={props.charging}>
        <View style={{ position: "absolute", left: 31,
          opacity: p.interpolate({ inputRange: [0, .5, 1], outputRange: [1, .4, 1] }) }}>
          <Glyph name="bolt" size={18} fill />
        </View>
      </If>
    </View>
    <Text style={caption()}>{Math.round(percent(props.value)) + "%"}</Text>
  </View>;
}

export function SignalStrength(props: ReadingProps & { scanning?: boolean; active?: boolean }) {
  const level = useTween(() => percent(props.value));
  const p = useLoop(() => !!props.scanning && props.active !== false, 2150, .45);
  return <Canvas testID={props.testID} style={{ width: 84, height: 72 }} role="summary"
    accessibilityLabel={(props.label ?? "信号") + " " + Math.round(percent(props.value)) + "%"} draw={cx => {
      cx.lineCap = "round"; cx.lineWidth = 7; cx.fillStyle = cx.strokeStyle = ink();
      cx.beginPath(); cx.arc(42, 58, 5, 0, tau); cx.fill();
      for (let i = 0; i < 3; i++) {
        const pulse = p.sub(.18 * i).interpolate({ inputRange: [0, .15, .4, .62], outputRange: [.2, 1, 1, .2] });
        cx.globalAlpha = props.scanning ? pulse :
          level.sub(i * 33).interpolate({ inputRange: [0, 22], outputRange: [.16, 1] });
        cx.beginPath(); cx.arc(42, 58, 18 + i * 14, Math.PI * 1.25, Math.PI * 1.75); cx.stroke();
      }
    }} />;
}

export function WaveMeter(props: { active?: boolean; levels?: readonly number[]; label?: string; testID?: string }) {
  const p = useLoop(() => props.active !== false && !props.levels, 1850, .26);
  const update = usePulse(() => props.levels, 150, true);
  let previous: readonly number[] = [];
  let current: readonly number[] = [];
  effect(() => {
    previous = current;
    current = props.levels ?? [];
  });
  return <Canvas testID={props.testID} style={{ width: 112, height: 58 }} role="image"
    accessibilityLabel={props.label ?? "均衡器"} draw={cx => {
      const bars = props.levels?.length ? Math.min(40, props.levels.length) : 11;
      const step = 112 / bars;
      cx.fillStyle = ink();
      for (let i = 0; i < bars; i++) {
        const wave = p.add(i * .27).mod(1).interpolate({ inputRange: [0, .24, .38, .63, .78, 1],
          outputRange: [7, 38, 22, 51, 15, 7].map(h => h * (.82 + .18 * Math.sin(i * 6.8))) });
        const start = percent(previous[i]);
        const h = props.levels ? update.mul(percent(props.levels[i]) - start).add(start).mul(.49).add(3) : wave;
        cx.beginPath(); cx.roundRect((i + .17) * step, h.mul(-1).add(55), step * .66, h, 1.2); cx.fill();
      }
    }} />;
}

/** Re-sample time on resume. The continuous second hand stays on the native timeline. */
export function SweepClock(props: { active?: boolean; time?: number; label?: string; testID?: string }) {
  const enabled = useDesktopMotionActive();
  const seconds = createAnimatedValue(0);
  effect(() => {
    function sync() {
      const date = new Date(props.time ?? Date.now());
      const value = date.getHours() % 12 * 3600 + date.getMinutes() * 60 + date.getSeconds() + date.getMilliseconds() / 1000;
      seconds.set(value);
      if (props.time === undefined && props.active !== false && enabled()) {
        void seconds.timing(value + 61, { duration: 61000, easing: "linear" });
        return true;
      }
    }
    if (sync()) {
      const timer = setInterval(sync, 60000);
      return () => { clearInterval(timer); void seconds.stop(); };
    }
  });
  return <Canvas testID={props.testID} style={{ width: 84, height: 84 }} accessibilityLabel={props.label ?? "本地时间"}
    role="image" draw={cx => {
      cx.translate(42, 42);
      cx.fillStyle = tile(); cx.strokeStyle = dim();
      cx.lineWidth = 1; cx.globalAlpha = .55;
      cx.beginPath(); cx.arc(0, 0, 40, 0, tau); cx.fill(); cx.stroke();
      cx.strokeStyle = cx.fillStyle = ink(); cx.lineCap = "round";
      for (let i = 0; i < 60; i++) {
        cx.globalAlpha = i % 5 ? .18 : .8;
        cx.lineWidth = i % 5 ? .7 : 1.6;
        cx.beginPath(); cx.moveTo(0, -36); cx.lineTo(0, i % 5 ? -34 : -31); cx.stroke();
        cx.rotate(tau / 60);
      }
      for (const [period, length, width] of [[43200, 20, 3.5], [3600, 29, 2.3], [60, 32, 1]]) {
        cx.save(); cx.globalAlpha = period === 60 ? .72 : 1; cx.lineWidth = width;
        cx.rotate(seconds.mul(tau / period));
        cx.beginPath(); cx.moveTo(0, 6); cx.lineTo(0, -length); cx.stroke(); cx.restore();
      }
      cx.globalAlpha = 1; cx.beginPath(); cx.arc(0, 0, 2.8, 0, tau); cx.fill();
    }} />;
}

export function FingerprintScan(props: { active?: boolean; complete?: boolean; testID?: string; label?: string }) {
  const phase = useLoop(() => props.active !== false && !props.complete, 2250, .62);
  return <View testID={props.testID} style={{ ...centered, width: 78, height: 74 }} role="status"
    accessibilityLabel={props.label ?? (props.complete ? "扫描完成" : "扫描中")}>
    <MotionSwitch value={Number(!!props.complete)} preset="pop" appear={false} render={done => done ?
      <Glyph name="check" size={52} /> :
      <Svg alt="" style={{ width: 64, height: 64 }} fadeDuration={0}
        xml={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path stroke="' + dim() +
          '" stroke-width="2" stroke-linecap="round" fill="none" d="M8 16Q31-10 55 15M3 36C1 0 61-3 61 34M8 45Q10 39 9 30C9 3 55 3 55 31Q55 39 60 44M12 51Q17 41 15 31C14 11 49 10 49 31Q49 44 55 50M17 56Q22 46 21 32C20 18 42 16 43 31Q43 46 50 55M23 59Q28 51 27 32C27 25 37 24 37 32Q37 48 45 59M29 61Q32 54 32 32M35 51Q36 56 39 61"/></svg>'} />} />
    <If when={!props.complete}>
      <View style={{ position: "absolute", width: 74, height: 2, top: 4, backgroundColor: ink(), borderRadius: 1,
        boxShadow: "0 0 8px " + ink(), transform: [{ translateY: phase.interpolate({ inputRange: [0, .5, 1], outputRange: [0, 65, 0] }) }] }} />
    </If>
  </View>;
}

export function VoicePulse(props: MotionControl<boolean> & { active?: boolean }) {
  const phase = useLoop(() => props.value && props.active !== false, 1280);
  return <Hit label={props.label ?? (props.value ? "静音" : "开启语音")} selected={props.value}
    testID={props.testID} run={() => props.onChange(!props.value)}>
    <View style={{ ...centered, gap: 4 }}>
      <View style={{ ...centered, width: 66, height: 66 }}>
        <View style={{ position: "absolute", width: 48, height: 48, borderRadius: 24, backgroundColor: ink(),
          opacity: props.value ? phase.mul(-.36).add(.36) : 0, transform: [{ scale: phase.mul(.38).add(1) }] }} />
        <View style={{ ...centered, width: 48, height: 48, borderRadius: 24, backgroundColor: props.value ? ink() : tile() }}>
          <Glyph name={props.value ? "mic" : "mute"} color={props.value ? token("card") : dim()} size={22} />
        </View>
      </View>
      <Canvas style={{ width: 74, height: 20 }} accessibilityElementsHidden draw={cx => {
        cx.fillStyle = ink();
        for (let i = 0; i < 15; i++) {
          const h = phase.add(.44 * i).mod(1).interpolate({ inputRange: [0, .25, .75, 1], outputRange: [2, 9, 3, 2] });
          cx.beginPath(); cx.roundRect(i * 5, props.value ? h.mul(-1).add(10) : 9, 2.5, props.value ? h.mul(2) : 2, 1); cx.fill();
        }
      }} />
    </View>
  </Hit>;
}

export function TransferProgress(props: ReadingProps & { direction?: "upload" | "download" }) {
  const p = useTween(() => percent(props.value), 660, 0);
  return <View style={{ ...centered, gap: 6 }} testID={props.testID} role="progressbar"
    accessibilityLabel={props.label} accessibilityValue={{ min: 0, max: 100, now: percent(props.value) }}>
    <MotionSwitch value={Number(props.value >= 100)} preset="pop" appear={false}
      render={done => <Glyph name={done ? "check" : props.direction === "download" ? "download" : "cloud"} size={43} />} />
    <Canvas accessibilityElementsHidden style={{ width: 100, height: 6 }} draw={cx => {
      cx.fillStyle = tile(); cx.beginPath(); cx.roundRect(0, 1, 100, 4, 2); cx.fill();
      cx.fillStyle = ink(); cx.beginPath(); cx.roundRect(0, 1, p, 4, 2); cx.fill();
    }} />
    <Text style={caption()}>{Math.round(percent(props.value)) + "%"}</Text>
  </View>;
}

export function RollingNumber(props: { value: number; testID?: string; label?: string }) {
  const places = () => Array.from(String(props.value), (_, i) => String(props.value).length - i);
  return <View style={row} testID={props.testID} accessible accessibilityLabel={(props.label ?? "") + props.value}>
    <Each of={places()} key={(place: number) => place}>{place =>
      <MotionSwitch value={String(props.value).at(-place()) ?? ""} preset={{ translateY: 19 }} exitPreset={{ translateY: -19 }}
        duration={320} style={{ overflow: "hidden" }} render={ch =>
          <Text style={{ ...title(), fontSize: 26, fontFamily: "monospace" }}>{ch}</Text>} />}</Each>
  </View>;
}

export function TrendLine(props: { values: readonly number[]; testID?: string; label?: string }) {
  const phase = usePulse(() => props.values, 750, true);
  return <View testID={props.testID} style={{ gap: 8 }}>
    <Text style={{ ...title(), fontSize: 17 }}>{props.label} {props.values.at(-1) ?? "—"}</Text>
    <Canvas style={{ width: 116, height: 42 }} accessibilityElementsHidden draw={cx => {
      const values = props.values.filter(Number.isFinite);
      const min = Math.min(...values), range = Math.max(1, Math.max(...values) - min);
      cx.lineWidth = 2; cx.strokeStyle = ink(); cx.lineJoin = "round"; cx.lineCap = "round";
      cx.beginPath();
      values.forEach((v, i) => {
        const x = 2 + i * 112 / Math.max(1, values.length - 1);
        const y = phase.mul(-34 * (v - min) / range).add(38);
        if (!i) cx.moveTo(x, y); else cx.lineTo(x, y);
      });
      cx.stroke();
    }} />
  </View>;
}
