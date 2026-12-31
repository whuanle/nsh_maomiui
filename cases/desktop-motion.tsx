import { cleanup, computed, effect, List, signal, Text, token, untracked, View } from "nsh";
import {
  Accordion, AvatarGroup, Badge, Button, OtpInput, Progress, Select, Skeleton, Slider, Switch, Tabs,
  TextField, Toggle, ToggleGroup, typography, useI18n, useLayoutWidth, useTheme,
} from "maomi-ui";
import {
  CopyButton, FavoriteButton, LikeButton, Loader, MotionGroup, MotionSwitch, ProgressRing, TypingIndicator,
  type LoaderVariant,
} from "maomi-ui-designs";
import { DesktopGauge, useDesktopMotionActive, type DesktopGaugeProps } from "maomi-ui-designs/desktop";

const groups = [
  ["加载", "Loading"], ["反馈", "Actions"], ["输入", "Input"], ["导航", "Navigation"],
  ["协作", "Messages"], ["文件", "Files"], ["设备", "Devices"],
];
export const desktopEffects = [
  ["orbit", "轨道圆点", 0], ["morph", "形状变换", 0], ["hourglass", "沙漏", 0], ["arcs", "双弧旋转", 0],
  ["cube", "立方旋转", 0], ["infinity", "无限轨迹", 0], ["skeleton", "骨架加载", 0],
  ["like", "爱心迸发", 1], ["favorite", "星标闪耀", 1], ["cart", "加入购物车", 1], ["copy", "复制完成", 1], ["day", "日夜切换", 1],
  ["otp", "密码分格输入", 2], ["password", "密码可见", 2], ["lock", "挂锁解锁", 2], ["scan", "指纹扫描", 2], ["tags", "标签多选", 2],
  ["slider", "倾斜滑块", 3], ["accordion", "折叠面板", 3], ["tabs", "下划线标签", 3], ["scroll", "滚动提示", 3],
  ["flip", "卡片翻转", 3], ["steps", "步骤推进", 3], ["typing", "正在输入", 4], ["stack", "通知堆叠", 4],
  ["avatars", "头像堆叠", 4], ["decode", "文字解码", 4], ["pulse", "语音脉冲", 4],
  ["ring", "分段圆环", 5], ["upload", "云端上传", 5], ["remove", "移入回收站", 5],
  ["battery", "电池充电", 6], ["signal", "信号扫描", 6], ["meter", "均衡器", 6], ["clock", "时钟扫动", 6], ["calendar", "翻页日历", 6],
] as const;

type Example = typeof desktopEffects[number];
const gauge = (key: string) => ["scan", "pulse", "battery", "signal", "meter", "clock"].includes(key);
const row = { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" } as const;
function source(example: Example, value: number) {
  const [key, name, group] = example;
  const code = (module: string, exports: string, jsx: string) => 'import { ' + exports + ' } from "' + module +
    '";\n\nexport function Example() {\n  return ' + jsx + ';\n}';
  const core = "maomi-ui";
  const designs = "maomi-ui-designs";
  if (group === 0 && key !== "skeleton") return code(designs, "Loader", '<Loader variant="' + key + '" />');
  if (gauge(key)) return code(designs + "/desktop", "DesktopGauge",
    '<DesktopGauge label="' + name + '" variant="' + key + '" value={' + value / 100 + '} />');
  switch (key) {
    case "skeleton": return code(core, "Skeleton", '<Skeleton count={2} animated />');
    case "like": return code(designs, "LikeButton", "<LikeButton count={128} />");
    case "favorite": return code(designs, "FavoriteButton", "<FavoriteButton />");
    case "copy": return code(designs, "CopyButton", '<CopyButton value="Maomi UI" />');
    case "day": return code(core, "Switch", '<Switch label="Night" />');
    case "otp": return code(core, "OtpInput", '<OtpInput length={4} masked accessibilityLabel="PIN" />');
    case "password": return code(core, "TextField", '<TextField type="password" label="PIN" />');
    case "lock": case "remove": return code(core, "Toggle", '<Toggle label="' + name + '" />');
    case "tags": return code(core, "ToggleGroup", '<ToggleGroup multiple options={[{ value:"a", label:"A" }, { value:"b", label:"B" }]} />');
    case "slider": return code(core, "Slider", '<Slider defaultValue={' + value + '} accessibilityLabel="Level" />');
    case "accordion": return code(core, "Accordion, Text", '<Accordion options={[{key:"a", title:"A", content:<Text>Details</Text>}]} />');
    case "tabs": return 'import { signal } from "nsh";\nimport { Tabs } from "maomi-ui";\nexport function Example() {\n  const tab = signal("a");\n  return <Tabs variant="line" value={tab()} onValueChange={tab.set} options={[{key:"a", label:"A"},{key:"b", label:"B"}]} />;\n}';
    case "steps": case "upload": return code(core, "Progress", '<Progress variant="' +
      (key === "steps" ? "steps" : "line") + '" value={' + value + '} showPercent />');
    case "typing": return code(designs, "TypingIndicator", "<TypingIndicator />");
    case "avatars": return code(core, "AvatarGroup", '<AvatarGroup items={[{name:"Li"}, {name:"Lin"}, {name:"Xia"}]} />');
    case "ring": return code(designs, "ProgressRing", '<ProgressRing segments={18} value={' + value + '} />');
    case "stack": return code(designs, "MotionGroup", '<MotionGroup items={["a","b"]} keyBy={n=>n} render={n=>n()} />');
    default: return code(designs, "MotionSwitch", '<MotionSwitch value={' + value + '} preset="' + preset(key) +
      '" render={n=>String(n)} />');
  }
}
const preset = (key: string) => key === "calendar" ? "flipX" : key === "flip" ? "flipY" : key === "cart" ? "fly" : "rise";

export function DesktopMotionTile(props: { example: Example; slow: boolean; inView: boolean; playback: number }) {
  const i18n = useI18n();
  const theme = useTheme();
  const page = useDesktopMotionActive();
  const [key, title, group] = props.example;
  const zh = () => i18n.locale().startsWith("zh");
  const label = () => zh() ? title : key[0].toUpperCase() + key.slice(1);
  const value = signal(36);
  const revision = signal(0);
  const playing = signal(false);
  const compact = () => theme.density === "compact";
  const enabled = () => props.inView && page();
  const active = () => playing() && enabled();
  const interval = () => props.slow ? 1400 : 540;
  let timer: number | undefined;
  function stop() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    playing.set(false);
  }
  function reset() {
    stop();
    value.set(36);
    revision.update(n => n + 1);
  }
  function play() {
    stop();
    if (enabled()) {
      playing.set(true);
      timer = setTimeout(stop, props.slow ? 4800 : 2400);
    }
    value.set(value() < 50 ? 88 : 20);
  }
  let sequence = props.playback;
  effect(() => {
    const next = props.playback;
    if (sequence === next) return;
    sequence = next;
    if (props.inView) untracked(play);
  });
  effect(() => { if (playing() && !enabled()) stop(); });
  cleanup(stop);
  const ink = () => ({ ...typography.subtitle, color: token("foreground") });
  function demo() {
    revision();
    const tab = signal("a");
    const open = signal(false);
    if (gauge(key)) return <DesktopGauge variant={key as DesktopGaugeProps["variant"]} label={label()}
      value={value() / 100} duration={interval()} active={props.inView} format={key === "clock" ? n => Math.round(n * 60) + " s" : undefined} />;
    if (group === 0 && key !== "skeleton") return <Loader variant={key as LoaderVariant} active={active()}
      label={label()} speed={props.slow ? 0.4 : 1} />;
    switch (key) {
      case "skeleton": return <View style={{ width: 142 }}><Skeleton count={2} animated={active()} /></View>;
      case "like": return <LikeButton count={128} />;
      case "favorite": return <FavoriteButton />;
      case "copy": return <CopyButton value="Maomi UI" />;
      case "day": return <Switch label={open() ? "☾" : "☀"} checked={open()} onChange={open.set} />;
      case "otp": return <OtpInput length={4} masked accessibilityLabel="PIN" />;
      case "password": return (
        <View style={{ ...row, width: 178 }}>
          <View style={{ flex: 1 }}><TextField type={open() ? "text" : "password"} defaultValue="1234" accessibilityLabel="PIN" /></View>
          <Toggle label={open() ? "Hide" : "Show"} size="small" pressed={open()} onPressedChange={open.set} />
        </View>
      );
      case "lock": return <Toggle label={open() ? "Unlocked" : "Locked"} pressed={open()} onPressedChange={open.set} />;
      case "tags": return <ToggleGroup multiple options={[{ value: "a", label: "JS" }, { value: "b", label: "TS" }]} />;
      case "slider": return <View style={{ width: 160, transform: [{ rotate: theme.motion === "normal" ? "-4deg" : "0deg" }] }}>
        <Slider value={value()} onChange={n => { if (typeof n === "number") value.set(n); }} accessibilityLabel={label()} />
      </View>;
      case "accordion": return <View style={{ width: 168 }}><Accordion size="small"
        options={[{ key: "a", title: label(), content: <Text style={ink()}>Maomi UI</Text> }]} /></View>;
      case "tabs": return <Tabs variant="line" value={tab()} onValueChange={tab.set}
        options={[{ key: "a", label: "A" }, { key: "b", label: "B" }]} />;
      case "steps": case "upload": return <View style={{ width: 166 }}>
        <Progress value={value()} steps={5} variant={key === "steps" ? "steps" : "line"} showPercent />
      </View>;
      case "typing": return <TypingIndicator active={active()} />;
      case "avatars": return <AvatarGroup items={[{ name: "Li" }, { name: "Lin" }, { name: "Xia" }]} />;
      case "ring": return <ProgressRing segments={18} value={value()} showPercent />;
      case "stack": return <MotionGroup items={value() > 50 ? ["A", "B", "C"] : ["A"]}
        keyBy={n => n} duration={interval()} stagger={90} render={item => <Badge label={item() + " · 1"} />} />;
      case "remove": return <Toggle label={open() ? "Undo" : "Remove"} pressed={open()} onPressedChange={open.set} />;
      default: return (
        <MotionSwitch value={value()} preset={preset(key)} duration={interval()} mode="out-in"
          render={n => <Text style={{ ...ink(), fontWeight: "700", fontSize: 20, lineHeight: 26 }}>
            {key === "cart" ? "+ " + (n > 50 ? 2 : 1) : key === "calendar" ? "Jun " + (n > 50 ? 18 : 17) :
              key === "flip" ? n > 50 ? "Back" : "Front" : key === "scroll" ? "↓ " + n + "%" : n > 50 ? "Maomi UI" : "M ···· UI"}
          </Text>} />
      );
    }
  }
  return (
    <View style={{ margin: 5, padding: compact() ? 8 : 12, gap: 7, borderRadius: 10, borderWidth: 1,
      borderColor: playing() ? theme.tokens.accent : theme.tokens.border, backgroundColor: theme.tokens.base }}
      testID={"effect-" + key}>
      <View style={row}>
        <Text style={{ ...ink(), flexGrow: 1, fontWeight: "600" }}>{label()}</Text>
        <Text testID={active() ? "playing-" + key : undefined} style={{ ...typography.caption, color: theme.tokens.textSecondary }}>
          {active() ? zh() ? "演示中" : "Playing" : groups[group][zh() ? 0 : 1]}
        </Text>
      </View>
      <View style={{ minHeight: 86, flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
        {demo}
      </View>
      <View style={row}>
        <Button label={zh() ? "重播" : "Play"} testID={"play-" + key} size="small"
          onPress={() => { if (!gauge(key) && !["ring", "steps", "upload", "stack", "cart", "flip", "calendar", "scroll", "decode", "slider"].includes(key))
            revision.update(n => n + 1);
          play(); }} />
        <Button testID={"reset-" + key} label={zh() ? "重置" : "Reset"} size="small" variant="text" onPress={reset} />
        <CopyButton testID={"copy-" + key} size="small" value={source(props.example, value())}
          labels={{ idle: zh() && !compact() ? "复制 TSX" : "TSX" }} />
      </View>
    </View>
  );
}

export interface MotionEntry { id: string; example: Example }

/** Recycle native list cells while following the surrounding Gallery scroll view. */
export function DesktopMotionGrid(props: { entries: MotionEntry[]; slow: boolean; playback: number }) {
  const layout = useLayoutWidth();
  const shown = signal<ReadonlySet<string>>(new Set());
  const theme = useTheme();
  const columns = computed(() => Math.max(1, Math.floor(layout.width() / (theme.density === "compact" ? 209 : 242))));
  return (
    <View onLayout={layout.onLayout}>
      <List each={props.entries} viewport="parent" numColumns={columns()} estimatedItemSize={192}
        keyExtractor={entry => entry.id} onViewableItemsChange={({ viewableItems }) =>
          shown.set(new Set(viewableItems.map(token => token.item.id)))}>
        {entry => () => {
          // A recycled cell must not reuse a prior example's input or timer.
          const item = entry();
          return <DesktopMotionTile example={item.example} slow={props.slow} playback={props.playback} inView={shown().has(item.id)} />;
        }}
      </List>
    </View>
  );
}

export function DesktopMotion() {
  const i18n = useI18n();
  const zh = () => i18n.locale().startsWith("zh");
  const search = signal("");
  const group = signal("all");
  const slow = signal(false);
  const playback = signal(0);
  const entries = desktopEffects.map(example => ({ id: example[0], example }));
  const results = computed(() => entries.filter(({ example: [key, name, index] }) =>
    (group() === "all" || index === Number(group())) && (key + " " + name).includes(search().trim().toLowerCase())));
  return (
    <View testID="desktop-motion" style={{ gap: 12 }}>
      <View style={row}>
        <View style={{ flexGrow: 1, minWidth: 160 }}>
          <TextField testID="effect-search" type="search" placeholder={zh() ? "搜索效果，如电池或 battery" : "Find an effect"}
            accessibilityLabel={zh() ? "搜索效果" : "Search effects"} value={search()} onChange={search.set} />
        </View>
        <Select accessibilityLabel={zh() ? "场景" : "Category"} value={group()} onChange={key => group.set(key ?? "all")}
          items={[{ value: "all", title: zh() ? "全部场景" : "All" }, ...groups.map((labels, i) =>
            ({ value: String(i), title: labels[zh() ? 0 : 1] }))]} />
        <Toggle label={zh() ? "慢放" : "Slow"} pressed={slow()} onPressedChange={slow.set} />
        <Button testID="effect-play" appearance="secondary" label={zh() ? "重播可见项" : "Play visible"}
          disabled={!results().length} onPress={() => playback.update(n => n + 1)} />
        <Button testID="effect-all" appearance="secondary" label={zh() ? "清除筛选" : "Clear"} onPress={() => {
          search.set(""); group.set("all");
        }} />
      </View>
      <Text testID="effect-count" style={{ ...typography.body, color: token("muted-foreground") }}>
        {results().length + (zh() ? " 项 · 使用演示读数。点击控件体验，循环预览会自动停止。" :
          " effects · Sample readings. Try the controls. Playback stops after a few seconds.")}
      </Text>
      <DesktopMotionGrid entries={results()} slow={slow()} playback={playback()} />
    </View>
  );
}
