import { effect, signal, Text, View, type CanvasRenderingContext2D } from "nsh";
import { MotionView, Svg } from "maomi-ui";
import { Canvas, currentWindow, Window, type FloatingAnchor } from "maomi-ui/platform";

// Half of each symmetric sprite, from the outside in. One cell is 2.5 pt at desktop size.
const helmet = [
  "..###...........", ".#LLL##.........", ".#WHHLL#........", ".#HSSBLH#..#####",
  ".#HSPPBBL##HHHHH", ".#LSRPPBLHHWWWWW", ".#LBSPRBBBBLLLBB", ".#LBBSSBBBBBBBBB",
  "#HLBBBBBBBSBBBSS", "#HBBBBBBBBBBBBBS", "#LBBBB##########", "#LBB##VVVVVVVVVV",
  "#LBS#VDDDDDDDDDD", "#LB#VDDDDDDDDDDD", "#BB#VDDDDDDDDDDD", "#BB#VDDDDDDDDDDD",
  "#SB#VDDDDDDDDDDD", "#SB#VDDDDDDDDDDD", "#SS#VDDDDDDDDDDD", ".#SB#VDDDDDDDDDD",
  ".#SSB#VVVVVVVVVV", "..#SSB##########", "...#SSSSBBBBBBBB", "....##SSSSSSSSSS",
  "......##########",
];
const jacket = [
  "..######", ".#BBOOOO", "#LBORRRR", "#LBB#YYY", "#BBB#YWW", "#BBBBS##",
  "#SBBBBBB", ".#SSSSSS", "..######",
];
const boot = ["..####.", ".#LLLB#", "#HHBBB#", "#BBBBB#", "#SSSSS#", ".#####."];
const paw = ["...##", "..#LB", ".#LBB", "#HBBB", "#LBB#", "#BSB#", ".#S#.", "..#.."];
const colors: Record<string, string> = {
  "#": "#172142", V: "#29427a", D: "#101d3a", S: "#4055b9", B: "#6084fa", L: "#82aeff",
  H: "#b4daff", W: "#f0fcff", P: "#ffb4b6", R: "#e65670", O: "#fa8257", Y: "#ffda77", M: "#85fff0",
};

function paint(cx: CanvasRenderingContext2D, lines: string[], x: number, y: number, mirror = false) {
  lines.forEach((line, j) => {
    for (let i = 0; i < line.length;) {
      const at = i++;
      while (line[i] === line[at]) i++;
      if (line[at] === ".") continue;
      cx.fillStyle = colors[line[at]];
      cx.fillRect(x + at, y + j, i - at, 1);
      if (mirror) cx.fillRect(48 - x - i, y + j, i - at, 1);
    }
  });
}

export function PixelCat(props: { size: number; awake: boolean; happy?: boolean }) {
  // Use discrete poses so the pixel edges stay sharp at the native scale.
  const frame = signal(0);
  effect(() => {
    const happy = !!props.happy;
    frame.set(0);
    if (!props.awake) return;
    let step = 0;
    const timer = setInterval(() => frame.set(++step % (happy ? 18 : 40)), happy ? 80 : 140);
    return () => clearInterval(timer);
  });
  return (
    <Canvas style={{ width: props.size, height: props.size, pointerEvents: "none" }} draw={(cx, box) => {
      const f = frame();
      const happy = !!props.happy;
      const bob = [0, 0, -1, -1, -2, -2, -2, -1, -1, 0][f % 10];
      const hop = happy ? [0, -2, -4, -3, -2, 0, -1, 0][f] ?? 0 : 0;
      const blink = f === 9 || f === 29;
      const look = f > 9 && f < 18 ? 1 : f > 28 && f < 36 ? -1 : 0;
      const wave = happy || (f >= 16 && f <= 22);
      cx.scale(box.width / 48, box.height / 48);
      cx.fillStyle = "#13244a28";
      cx.fillRect(12, 44, 24, 2);
      cx.fillRect(15, 46, 18, 1);
      cx.translate(0, hop);
      cx.save();
      cx.translate(32, 39);
      cx.rotate([-.22, -.1, 0, .12, .21, .12, 0, -.1][f % 8]);
      paint(cx, [
        ".........###.", "........#HHH#", "........#WWL#", "........#LLB#", "........#BBB#",
        ".......#LBB#.", ".......#SSS#.", ".....##BBB#..", "..###LLBB#...", "##BBBBSS#....",
        "SSSSSS##.....", "######.......",
      ], -2, -9);
      cx.restore();
      paint(cx, boot, 15, 39, true);
      cx.translate(0, bob === -2 ? -1 : 0);
      paint(cx, jacket, 16, 31, true);
      if (!wave) paint(cx, paw, 12, 32);
      cx.save();
      cx.translate(48, 0);
      cx.scale(-1, 1);
      paint(cx, paw, 12, 32);
      cx.restore();
      cx.translate(0, Math.max(-1, bob));
      paint(cx, helmet, 8, 7, true);
      paint(cx, [".WWHHHHHHH", "WHHHHLLLLL", "HLLL......"], 11, 13);
      paint(cx, ["..Y..", ".YWY.", "YYWYY", ".OYO.", "..O.."], 32, 13);
      paint(cx, ["PPP", "RR."], 13, 24, true);
      if (wave) {
        const lift = f % 4 < 2 ? 0 : 1;
        paint(cx, [
          ".##.##.##.", "#HH#HH#LH#", "#LLHLHLLL#", "#LLPPLPLL#", "#LPPPPPLB#",
          ".#LPPPLBB#", ".#BBBBBS##", "..#SSSBSB#", "...####BB#", ".......##.",
        ], 7 + lift, 26 + lift);
        paint(cx, ["##", "BB#", "SS#", "##"], 15, 33);
      }
      if (happy) paint(cx, ["RR.RR", "RPRRR", "RRRRR", ".RRR.", "..R.."], 2, 12 - (f % 5));
      cx.translate(happy ? 0 : look, 0);
      if (happy) paint(cx, [".MM.", "M..M"], 16, 21, true);
      else if (blink) paint(cx, ["MMMM"], 16, 23, true);
      else paint(cx, [".MM", "WMM", "MMM", "MMM", ".MM"], 17, 20, true);
      paint(cx, ["M..", ".MM"], 21, 24, true);
    }} />
  );
}

export type PetNotice = { title: string; body: string; kind: "done" | "timer" | "hello" };
type Action = "note" | "timer" | "bell";
const paths = {
  note: "M12 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6M16.8 3.3a2.6 2.6 0 0 1 3.7 3.7L12 15.5l-4 1 1-4Z",
  timer: "M12 5a8 8 0 1 1 0 16 8 8 0 1 1 0-16M10 2h4M12 9v4l3 2M18 7l2-2",
  bell: "M5.5 10a6.5 6.5 0 1 1 13 0c0 4 2 5 2 7h-17c0-2 2-3 2-7M10 20q2 3 4 0",
  done: "M5 12l4.5 4.5L19 7",
  hello: "M12 2c1.2 7 3 9 10 10-7 1-8.8 3-10 10-1.2-7-3-9-10-10 7-1 8.8-3 10-10Z",
  close: "M6 6l12 12M18 6 6 18",
};

function Icon(props: { name: keyof typeof paths; color: string; size: number }) {
  return <Svg alt="" fadeDuration={0} style={{ width: props.size, height: props.size, pointerEvents: "none" }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="' + paths[props.name] +
      '" fill="none" stroke="' + props.color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'} />;
}

export function PetBar(props: {
  seconds: number; labels: Record<Action, string>; onAction?: (action: Action) => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 4, height: 39,
      backgroundColor: "#18191e", borderRadius: 22, borderWidth: 1, borderColor: "#44454b" }}>
      {(["note", "timer", "bell"] as const).map((name, i) => (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {i > 0 && <View style={{ width: 1, height: 16, backgroundColor: "#3c3d44" }} />}
          <View role="button" accessibilityLabel={props.labels[name]} testID={props.onAction ? "pet-" + name : undefined}
            onPress={() => props.onAction?.(name)} hoverStyle={{ backgroundColor: "#373940" }}
            activeStyle={{ backgroundColor: "#494d5a" }}
            style={{ width: 38, height: 31, borderRadius: 16, alignItems: "center", justifyContent: "center" }}>
            {name === "timer" && props.seconds > 0
              ? <Text style={{ fontWeight: "700", fontSize: 13, color: "#a2eedc" }}>{props.seconds}s</Text>
              : <Icon name={name} size={18} color="#fafafa" />}
          </View>
        </View>
      ))}
    </View>
  );
}

export function NoticeBubble(props: { notice: PetNotice; dismiss(): void; still: boolean; dismissLabel: string }) {
  const color = () => props.notice.kind === "done" ? "#56e2a2" : props.notice.kind === "timer" ? "#ffce76" : "#a0c0ff";
  return (
    <MotionView preset={props.still ? "none" : "rise"} style={{ width: "100%", maxWidth: 318 }}>
      <View testID="pet-notice" accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", height: 62,
        paddingLeft: 15, paddingRight: 9, gap: 10, borderRadius: 28, backgroundColor: "#18191e", borderWidth: 1, borderColor: "#44454b" }}>
        <View style={{ width: 22, height: 22, backgroundColor: color(), borderRadius: 11, alignItems: "center", justifyContent: "center" }}>
          <Icon name={props.notice.kind} size={16} color="#0d1a28" />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: "#fafafa", numberOfLines: 1 }}>{props.notice.title}</Text>
          <Text style={{ fontSize: 13, color: "#c5c6cd", numberOfLines: 1 }}>{props.notice.body}</Text>
        </View>
        <View role="button" accessibilityLabel={props.dismissLabel} onPress={props.dismiss} testID="pet-dismiss"
          style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" }}
          hoverStyle={{ backgroundColor: "#383a42" }}>
          <Icon name="close" size={15} color="#c5c6cd" />
        </View>
      </View>
    </MotionView>
  );
}

// Keep notifications separate so even a wide bubble doesn't leave an invisible hit area around the pet.
export function PetNoticeWindow(props: {
  anchor: FloatingAnchor; topmost: boolean; through: boolean; notice: PetNotice;
  dismiss(): void; still: boolean; dismissLabel: string;
}) {
  function frame() {
    const { origin, size, workArea } = props.anchor;
    const left = workArea?.origin.x ?? 0;
    const top = workArea?.origin.y ?? 0;
    const right = left + (workArea?.size.width ?? Infinity);
    const bottom = top + (workArea?.size.height ?? Infinity);
    const width = Math.min(318, right - left);
    const height = Math.min(62, bottom - top);
    const x = Math.min(right - width, Math.max(left, origin.x + (size.width - width) / 2));
    const above = origin.y - height - 6;
    const y = above >= top ? above : Math.min(bottom - height, origin.y + size.height + 6);
    return { origin: { x, y }, size: { width, height } };
  }
  function Content() {
    const win = currentWindow();
    effect(() => win.setBounds(frame()));
    return <NoticeBubble notice={props.notice} still={props.still} dismiss={props.dismiss} dismissLabel={props.dismissLabel} />;
  }
  return (
    <Window id="maomi-float-pet-notice" title={props.notice.title} kind="panel" frame="none" transparent shadow={false}
      activate={false} focusable={false} taskbar={false} resizable={false} movable={false} closeOnBlur={false}
      level={props.topmost ? "floating" : "normal"} pointerEvents={props.through ? "none" : "auto"}
      defaultPosition={frame().origin} defaultSize={frame().size} onOpenChange={e => { if (!e.open) props.dismiss(); }}>
      <Content />
    </Window>
  );
}
