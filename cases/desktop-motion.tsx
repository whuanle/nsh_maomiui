import { cleanup, computed, effect, List, signal, Text, token, untracked, View, type JSX } from "nsh";
import {
  Accordion, AvatarGroup, Badge, Button, DragDropProvider, Draggable, DropZone, Menu, OtpInput,
  Progress, Scroll, Select, Skeleton, Slider, Switch, Tabs, type ScrollRef,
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
  const stateful = (imports: string, state: string, jsx: string, extra = "") =>
    'import { signal, Text, View } from "nsh";\nimport { ' + imports + ' } from "maomi-ui";\n' + extra +
    '\nexport function Example() {\n  ' + state + '\n  return ' + jsx + ';\n}';
  const transitions = 'import { MotionSwitch } from "maomi-ui-designs";\n';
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
    case "lock": return stateful("Toggle", "const open = signal(false);",
      '<Toggle label={open() ? "Unlocked" : "Locked"} pressed={open()} onPressedChange={open.set} />');
    case "cart": return stateful("Button, Badge", "const n = signal(0);",
      '<View><Button label="Add" onPress={() => n.update(i => i + 1)} /><MotionSwitch value={n()} preset="fly" render={i => <Badge label={"Cart " + i} />} /></View>', transitions);
    case "scroll": return stateful("Scroll", "const y = signal(0);",
      '<View><Text>{y()} px</Text><Scroll style={{height:66}} onScroll={e => y.set(Math.round(e.offset.y))}><View style={{height:220}}><Text>Readings</Text></View></Scroll></View>');
    case "remove": return stateful("Button, DragDropProvider, Draggable, DropZone", "const gone = signal(false);",
      '<DragDropProvider><Draggable type="note" value="a" label="Draft" disabled={gone()}><Text>{gone() ? "Removed" : "Draft"}</Text></Draggable><DropZone id="bin" label="Bin" accept="note" onDrop={() => gone.set(true)}><Button label={gone() ? "Undo" : "Remove"} onPress={() => gone.set(!gone())} /></DropZone></DragDropProvider>');
    case "calendar": return stateful("Button", "const stamp = signal(Date.now());",
      '<View><MotionSwitch value={stamp()} preset="flipX" render={n => <Text>{new Date(n).getDate()}</Text>} /><Button label="Next" onPress={() => { const d = new Date(stamp()); d.setDate(d.getDate() + 1); stamp.set(d.getTime()); }} /></View>', transitions);
    case "flip": return stateful("Button", "const side = signal(0);",
      '<View><MotionSwitch value={side()} preset="flipY" render={n => <Text>{n ? "Back" : "Front"}</Text>} /><Button label="Flip" onPress={() => side.set(1 - side())} /></View>', transitions);
    case "decode": return stateful("Button", 'const word = "Maomi UI"; const n = signal(0);',
      '<View><Text>{word.slice(0, n()) + "·".repeat(word.length - n())}</Text><Button label="Reveal" onPress={() => n.update(i => (i + 1) % (word.length + 1))} /></View>');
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
    default: throw new Error("No snippet for " + key);
  }
}

export type DemoFooter = (name: string) => JSX.Element;

export function DesktopMotionTile(props: { example: Example; slow: boolean; inView: boolean; playback: number; footer?: DemoFooter }) {
  const i18n = useI18n();
  const theme = useTheme();
  const page = useDesktopMotionActive();
  const [key, title, group] = props.example;
  const zh = () => i18n.locale().startsWith("zh");
  const label = () => zh() ? title : key[0].toUpperCase() + key.slice(1);
  const value = signal(36);
  const revision = signal(0);
  const open = signal(false);
  const offline = signal(false);
  const tags = signal<string[]>(["a"]);
  const pin = signal("");
  const count = signal(1);
  const offset = signal(0);
  const day = signal(0);
  const samples = signal<string[]>(["A"]);
  const revealed = signal(8);
  const t = (cn: string, en: string) => zh() ? cn : en;
  const text = "Maomi UI";
  let list: ScrollRef | undefined;
  const playing = signal(false);
  const compact = () => theme.density === "compact";
  const enabled = () => props.inView && page();
  const active = () => playing() && enabled();
  const interval = () => !enabled() ? 0 : props.slow ? 1400 : theme.transitions.control ?? 540;
  let timer: number | undefined;
  function stop() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    playing.set(false);
  }
  function reset() {
    stop();
    open.set(false);
    offline.set(false);
    tags.set(["a"]);
    pin.set("");
    count.set(1);
    day.set(0);
    samples.set(["A"]);
    offset.set(0);
    revealed.set(text.length);
    value.set(36);
    revision.update(n => n + 1);
  }
  function choose(next: boolean) {
    offline.set(false);
    open.set(next);
    value.set(next ? 88 : 20);
    if (key === "scroll") list?.scrollTo({ y: next ? 140 : 0, animated: enabled() });
    if (key === "tags") tags.set(next ? ["a", "b"] : ["a"]);
    if (key === "stack") samples.set(next ? ["A", "B", "C"] : ["A"]);
    if (key === "otp" && (!pin() || pin() === "2468")) pin.set(next ? "2468" : "");
    if (key === "cart") count.set(next ? 2 : 1);
    if (key === "calendar") day.set(next ? 1 : 0);
  }
  function play() {
    stop();
    if (enabled()) {
      playing.set(true);
      timer = setTimeout(stop, props.slow ? 4800 : 2400);
    }
    choose(key === "scroll" ? !offset() : gauge(key) || ["slider", "ring", "steps", "upload"].includes(key)
      ? value() < 50 : !open());
  }
  let sequence = props.playback;
  effect(() => {
    const next = props.playback;
    if (sequence === next) return;
    sequence = next;
    if (props.inView) untracked(play);
  });
  effect(() => { if (playing() && !enabled()) stop(); });
  // The final text is available to assistive technology throughout. Stop the
  // reveal immediately on scroll-out, background, reset or motion reduction.
  if (key === "decode") effect(() => {
    if (!active()) { revealed.set(text.length); return; }
    let n = 0;
    revealed.set(n);
    const timer = setInterval(() => {
      revealed.set(++n);
      if (n >= text.length) clearInterval(timer);
    }, Math.max(25, Math.min(210, Math.round(interval() / 6))));
    return () => clearInterval(timer);
  });
  cleanup(stop);
  const ink = () => ({ ...typography.subtitle, color: token("foreground") });
  function demo() {
    revision();
    const basic = () => ({ ...ink(), fontWeight: "600", textAlign: "center" } as const);
    const next = () => open.set(!open());
    const highContrast = () => theme.appearance === "highContrast";
    // @demo scan pulse battery signal meter clock
    if (gauge(key)) return <DesktopGauge variant={key as DesktopGaugeProps["variant"]} label={label()}
      testID={"meter-" + key} value={offline() ? null : value() / 100} duration={interval()} active={props.inView} format={key === "clock" ? n => Math.round(n * 60) + " s" : undefined} />;
    // @demo orbit morph hourglass arcs cube infinity skeleton
    if (group === 0) return <View style={{ alignItems: "center" }}>
      <If when={!open() || active()}>
        {key === "skeleton" ? <View style={{ width: 142 }}><Skeleton count={2} animated={active()} /></View> :
          <Loader variant={key as LoaderVariant} active={active()} label={label()} speed={props.slow ? 0.4 : 1} />}
      </If>
      <If when={open() && !active()}><Badge label={t("加载完成", "Loaded")} /></If>
    </View>;
    switch (key) {
      case "like": return <LikeButton liked={open()} count={128 + Number(open())} onChange={open.set} />;
      case "favorite": return <FavoriteButton selected={open()} onChange={open.set} />;
      case "copy": return <View style={{ alignItems: "center", gap: 4 }}>
        <CopyButton value={text} onCopied={() => open.set(true)} />
        <If when={open()}><Text style={ink()}>{text}</Text></If>
      </View>;
      case "cart": return <View style={{ ...row, gap: 20 }}>
        <Button size="small" testID="cart-add" label={t("加入", "Add")} onPress={() => count.update(n => n + 1)} />
        <MotionSwitch value={count()} duration={interval()} preset={{ translateX: -48, translateY: -12, scale: .6 }}
          render={n => <Badge label={(zh() ? "购物车 " : "Cart ") + n} />} />
      </View>;
      case "day": return <View style={{ padding: 12, borderRadius: 16, backgroundColor: highContrast()
        ? theme.tokens.base : open() ? "#23305b" : "#fbe7ad", transitionProperty: "background-color", transitionDuration: interval() }}>
        <View style={row}>
          <Text style={{ ...basic(), color: highContrast() ? theme.tokens.text : open() ? "#fff" : "#483719" }}>
            {open() ? t("☾ 夜间", "☾ Night") : t("☀ 白天", "☀ Day")}
          </Text>
          <Switch accessibilityLabel={label()} checked={open()} onChange={open.set} />
        </View>
      </View>;
      case "otp": return <OtpInput length={4} testID="sample-otp" masked value={pin()} onChange={pin.set} accessibilityLabel="PIN" />;
      case "password": return (
        <View style={{ ...row, width: 178 }}>
          <View style={{ flex: 1 }}><TextField type={open() ? "text" : "password"} testID="sample-secret" defaultValue="1234" accessibilityLabel="PIN" /></View>
          <Toggle testID="sample-reveal" label={open() ? t("隐藏", "Hide") : t("显示", "Show")} size="small" pressed={open()} onPressedChange={open.set} />
        </View>
      );
      case "lock": return <View style={row}>
        <View style={{ width: 20, alignItems: "center" }} accessibilityElementsHidden>
          <View style={{ width: 14, height: 12, borderWidth: 2, borderColor: theme.tokens.text, borderRadius: 7,
            marginBottom: -5, transform: [{ translateY: open() ? -5 : 0 }, { translateX: open() ? 5 : 0 }],
            transitionProperty: "transform", transitionDuration: interval() }} />
          <View style={{ width: 20, height: 15, borderRadius: 4, backgroundColor: theme.tokens.accent }} />
        </View>
        <Toggle label={open() ? t("已解锁", "Unlocked") : t("已锁定", "Locked")} pressed={open()} onPressedChange={open.set} />
      </View>;
      case "tags": return <ToggleGroup multiple value={tags()} onValueChange={items => { tags.set(items); open.set(items.includes("b")); }} options={[{ value: "a", label: "JS" }, { value: "b", label: "TS" }]} />;
      case "slider": return <View style={{ width: 160, transform: [{ rotate: enabled() ? (value() - 50) / 10 + "deg" : "0deg" }] }}>
        <Slider value={value()} onChange={n => { if (typeof n === "number") value.set(n); }} accessibilityLabel={label()} />
      </View>;
      case "accordion": return <View style={{ width: 168 }}><Accordion size="small"
        openKeys={open() ? ["a"] : []} onOpenChange={keys => open.set(keys.length > 0)}
        options={[{ key: "a", title: label(), content: <Text style={ink()}>Maomi UI</Text> }]} /></View>;
      case "tabs": return <Tabs variant="line" value={open() ? "b" : "a"} onValueChange={tab => open.set(tab === "b")}
        options={[{ key: "a", label: "A" }, { key: "b", label: "B" }]} />;
      case "steps": case "upload": return <View style={{ width: 166 }}>
        <Progress value={value()} steps={5} variant={key === "steps" ? "steps" : "line"} showPercent />
      </View>;
      case "typing": return <TypingIndicator active={active()} />;
      case "avatars": return <AvatarGroup items={open() ? [{ name: "Li" }, { name: "Lin" }, { name: "Xia" },
        { name: "Kai" }] : [{ name: "Li" }, { name: "Lin" }]} />;
      case "ring": return <ProgressRing segments={18} value={value()} showPercent />;
      case "stack": return <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <MotionGroup items={samples()} keyBy={n => n} duration={interval()} stagger={enabled() ? 70 : 0}
          render={item => <Badge label={item() + (zh() ? " · 新消息" : " · New")} />} />
        <Button size="small" variant="text" testID="stack-read" disabled={!samples().length}
          label={t("已读", "Read")} onPress={() => samples.update(items => items.slice(1))} />
      </View>;
      case "remove": return <DragDropProvider>
        <View style={row}>
          <Draggable type="demo" testID="bin-file" label={t("移动草稿", "Move draft")} value="note" disabled={open()}>
            <Text style={{ ...ink(), padding: 7 }}>{open() ? t("已移除", "Removed") : "⠿  note.md"}</Text>
          </Draggable>
          <DropZone id="bin" testID="bin" accept="demo" label={t("回收站", "Bin")} overClass="rounded-lg bg-accent"
            onDrop={() => open.set(true)}>
            <Button size="small" testID="bin-action" appearance="secondary" onPress={next}
              label={open() ? t("撤销", "Undo") : t("移除", "Remove")} />
          </DropZone>
        </View>
      </DragDropProvider>;
      case "scroll": return <View style={row}>
        <Scroll testID="scroll-example" style={{ width: 100, height: 66 }} focusable accessibilityLabel={label()}
          scrollRef={ref => { list = ref; }} onScroll={event => offset.set(Math.max(0, Math.round(event.offset.y)))}>
          {Array.from({ length: 10 }, (_, i) => <Text style={{ ...ink(), lineHeight: 22 }}>{t("记录 ", "Item ") + (i + 1)}</Text>)}
        </Scroll>
        <Button testID="scroll-jump" size="small" variant="text" label={(offset() ? "↑ " : "↓ ") + offset()}
          accessibilityLabel={offset() ? t("回到顶部", "Top") : t("向下滚动", "Scroll down")}
          onPress={() => choose(!offset())} />
      </View>;
      case "decode": return <Text accessible accessibilityLabel={text} testID="decoded"
        style={{ ...basic(), fontSize: 20, lineHeight: 28, letterSpacing: 1 }}>
        {text.slice(0, revealed()) + "·".repeat(text.length - revealed())}
      </Text>;
      case "flip": return <View style={row}>
        <MotionSwitch value={Number(open())} preset="flipY" duration={interval()}
          render={n => <View style={{ width: 85, height: 58, padding: 7, justifyContent: "center", borderRadius: 9,
            backgroundColor: highContrast() ? theme.tokens.base : n ? "#234250" : "#393766" }}>
            <Text style={{ ...basic(), color: highContrast() ? theme.tokens.text : "#ffffff" }}>{n ? "•• 8042" : "Maomi"}</Text>
          </View>} />
        <Button label={t("翻面", "Flip")} size="small" onPress={next} />
      </View>;
      case "calendar": return <View style={row}>
        <Button label="‹" size="small" variant="text" accessibilityLabel={t("前一天", "Previous day")} onPress={() => day.update(n => n - 1)} />
        <MotionSwitch value={day()} preset="flipX" duration={interval()} render={n => {
          const date = new Date();
          date.setDate(date.getDate() + n);
          return <View style={{ width: 70, borderWidth: 1, borderColor: theme.tokens.border, borderRadius: 10, overflow: "hidden" }}>
            <Text style={{ ...basic(), backgroundColor: theme.tokens.accent, color: token("primary-foreground") }}>
              {date.getFullYear() + " / " + (date.getMonth() + 1)}
            </Text>
            <Text style={{ ...basic(), fontSize: 24, lineHeight: 34 }}>{date.getDate()}</Text>
          </View>;
        }} />
        <Button label="›" size="small" variant="text" accessibilityLabel={t("后一天", "Next day")} onPress={() => day.update(n => n + 1)} />
      </View>;
    }
  }
  return (
    <View style={{ margin: 5, padding: compact() ? 8 : 12, gap: 7, borderRadius: 10, borderWidth: 1,
      borderColor: playing() ? theme.tokens.accent : theme.tokens.border, backgroundColor: theme.tokens.base }}
      testID={"effect-" + key}>
      <View style={row}>
        <Text style={{ ...ink(), flexGrow: 1, fontWeight: "600" }}>{label()}</Text>
        <Menu placement="bottom" align="end" trigger={<Button testID={"state-" + key}
          size="small" variant="text" accessibilityLabel={label() + t("状态", " state")}
          label={active() ? t("演示中", "Playing") : (offline() ? t("离线", "Offline") : groups[group][zh() ? 0 : 1]) + " ▾"} />}
          items={[{ id: "initial", label: t("初始状态", "Initial") }, { id: "changed", testID: "changed-" + key,
            label: t("变更后", "Updated") }, ...(gauge(key) ? [{ id: "offline", testID: "offline-" + key, label: t("离线", "Offline") }] : [])]}
          onSelect={id => { stop(); if (id === "offline") offline.set(true); else if (id === "initial") reset(); else choose(true); }} />
      </View>
      <View style={{ minHeight: 86, flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
        {demo}
      </View>
      <View style={row}>
        <View testID={active() ? "playing-" + key : undefined}>
          <Button label={t("重播", "Play")} testID={"play-" + key} size="small" onPress={play} />
        </View>
        <Button testID={"reset-" + key} label={zh() ? "重置" : "Reset"} size="small" variant="text" onPress={reset} />
        <CopyButton testID={"copy-" + key} size="small" value={source(props.example, value())}
          labels={{ idle: zh() && !compact() ? "复制 TSX" : "TSX" }} />
      </View>
      {props.footer?.(key)}
    </View>
  );
}

export interface MotionEntry { id: string; example: Example }

/** Recycle native list cells while following the surrounding Gallery scroll view. */
export function DesktopMotionGrid(props: { entries: MotionEntry[]; slow: boolean; playback: number; footer?: DemoFooter }) {
  const layout = useLayoutWidth();
  const shown = signal<ReadonlySet<string>>(new Set());
  const theme = useTheme();
  const columns = computed(() => Math.max(1, Math.floor(layout.width() / (theme.density === "compact" ? 209 : 242))));
  return (
    <View onLayout={layout.onLayout}>
      <List each={props.entries} viewport="parent" numColumns={columns()} estimatedItemSize={props.footer ? 226 : 192}
        keyExtractor={entry => entry.id} onViewableItemsChange={({ viewableItems }) =>
          shown.set(new Set(viewableItems.map(token => token.item.id)))}>
        {entry => () => {
          // A recycled cell must not reuse a prior example's input or timer.
          const item = entry();
          return <DesktopMotionTile example={item.example} slow={props.slow} playback={props.playback}
            footer={props.footer} inView={shown().has(item.id)} />;
        }}
      </List>
    </View>
  );
}

export function DesktopMotion(props: { footer?: DemoFooter } = {}) {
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
      <DesktopMotionGrid entries={results()} slow={slow()} playback={playback()} footer={props.footer} />
    </View>
  );
}
