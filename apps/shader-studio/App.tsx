import { cleanup, Clipboard, keymap, mount, reduceMotion, Scroll, signal, Text, token, View } from "nsh";
import { Button as BaseButton } from "nsh/base";
import { Button, Slider, Svg, Switch, ToggleGroup, Tooltip, typography, useLayoutWidth } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import logo from "./icon.svg?url";
import { artwork, formats, initial, presets, type Format, type Scene } from "./scene";
import { gpu, Preview, renderer } from "./Preview";
import { sample, saveArt } from "./exports";

const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const;
const heading = () => ({ ...typography.subtitle, color: token("foreground"), fontWeight: "600" } as const);
const label = () => ({ ...typography.body, color: token("muted-foreground") });
const divider = () => ({ height: 1, backgroundColor: token("border") });
const icons = {
  code: "M7 7 2 12l5 5M17 7l5 5-5 5M14 4l-4 16",
  save: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  back: "M8 4 2 10l6 6M3 10h11q7 0 7 9",
  forward: "M16 4l6 6-6 6m5-6H10q-7 0-7 9",
  close: "M5 5l14 14M5 19 19 5",
};
function Icon(props: { name: keyof typeof icons; color?: string }) {
  return <Svg alt="" style={{ width: 16, height: 16 }} fadeDuration={0}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="' + icons[props.name] +
      '" fill="none" stroke="' + (props.color ?? token("foreground")) +
      '" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/></svg>'} />;
}

function HistoryButton(props: { icon: "back" | "forward"; name: string; disabled: boolean; action(): void }) {
  return <BaseButton testID={props.icon} accessibilityLabel={props.name} tooltip={<Tooltip label={props.name} />}
    onPress={props.action} disabled={props.disabled} class="focus-visible:outline-2! focus-visible:outline-ring!"
    style={{ padding: 8, opacity: props.disabled ? .35 : 1, borderRadius: 6 }}
    hoverStyle={{ backgroundColor: token("secondary") }}>
    <Icon name={props.icon} />
  </BaseButton>;
}

function workspace() {
  const scene = signal(initial());
  const mode = renderer();
  const showingCode = signal(false);
  const undo = signal<Scene[]>([]), redo = signal<Scene[]>([]);
  const message = signal("");
  const busy = signal(false);
  let group = "", lastChange = 0;
  function apply(next: Scene) {
    scene.set(next);
    message.set("");
  }
  function edit(patch: Partial<Scene>, control = "") {
    const next = { ...scene(), ...patch };
    if (JSON.stringify(next) === JSON.stringify(scene())) return;
    const now = Date.now();
    if (!control || group !== control || now - lastChange > 400) undo.set([...undo().slice(-39), scene()]);
    group = control;
    lastChange = now;
    redo.set([]);
    apply(next);
  }
  function restore(from: typeof undo, to: typeof redo) {
    const previous = from().at(-1);
    if (!previous) return;
    group = "";
    from.set(from().slice(0, -1));
    to.set([...to(), scene()]);
    apply(previous);
  }
  const back = () => restore(undo, redo);
  const forward = () => restore(redo, undo);
  async function output(action: "copy" | "svg") {
    if (busy()) return;
    busy.set(true);
    message.set("");
    const snapshot = scene();
    try {
      if (action === "copy") {
        const result = await Clipboard.writeText(sample(snapshot, mode.enabled() && mode.animated()));
        message.set(result === "written" ? "已复制完整 TSX" : result === "requested" ? "已请求复制代码" : "剪贴板不可用");
      } else if (await saveArt(snapshot)) message.set("已保存静态 SVG");
    } catch {
      message.set(action === "copy" ? "复制失败，请检查剪贴板权限" : "保存失败，请重新选择位置");
    } finally { busy.set(false); }
  }
  cleanup(keymap.bind({ "mod+z": back, "mod+shift+z": forward, "mod+s": () => void output("svg"),
    escape: () => showingCode.set(false) }, { when: "notEditing" }));
  return { scene, mode, edit, showingCode, undo, redo, back, forward, message, busy, output };
}
type Workspace = ReturnType<typeof workspace>;

function Settings(props: { studio: Workspace }) {
  const { scene, edit, mode } = props.studio;
  const adjust = (field: "x" | "y" | "radius" | "hills", name: string, min: number, max: number) =>
    <View>
      <View style={row}>
        <Text style={{ ...label(), flex: 1, color: token("foreground") }}>{name}</Text>
        <Text testID={field + "-value"} style={label()}>{scene()[field] + "%"}</Text>
      </View>
      <Slider testID={field} size="small" accessibilityLabel={name} min={min} max={max} step={1} value={scene()[field]}
        onChange={value => { if (typeof value === "number") edit({ [field]: value }, field); }} />
    </View>;
  return <Scroll testID="settings" style={{ flex: 1, backgroundColor: token("card"), borderLeftWidth: 1, borderColor: token("border") }}
    contentStyle={{ padding: 20, gap: 15 }}>
    <View style={row}>
      <Text style={{ ...heading(), flex: 1 }}>画面设置</Text>
      <Button label="重置" testID="reset" size="small" appearance="subtle" color="primary" onPress={() => edit(initial())} />
    </View>
    <ToggleGroup accessibilityLabel="画幅" variant="solid" value={scene().format} itemClass="flex-1"
      class="bg-secondary rounded-lg p-1" allowDeselect={false}
      options={(Object.keys(formats) as Format[]).map((value, i) => ({ label: value, value, testID: "format-" + i }))}
      onValueChange={format => { if (format) edit({ format }); }} />
    <View style={divider()} />
    <Text style={heading()}>日轮</Text>
    {adjust("x", "水平位置", 10, 90)}
    {adjust("y", "距顶部", 10, 60)}
    {adjust("radius", "半径", 5, 24)}
    <View style={divider()} />
    <View style={row}>
      <Text style={{ ...heading(), flex: 1 }}>山景</Text>
      <Button label="换一座山" testID="seed" size="small" appearance="secondary"
        onPress={() => edit({ seed: (scene().seed + 1) % 100 })} />
    </View>
    {adjust("hills", "起伏", 15, 100)}
    <View style={{ ...row, gap: 22 }}>
      <Switch label="星光" testID="stars" checked={scene().stars} onChange={stars => edit({ stars })} />
      <Switch label="帆船" testID="sail" checked={scene().sail} onChange={sail => edit({ sail })} />
    </View>
    <View style={divider()} />
    <View style={row}>
      <Text style={{ ...heading(), flex: 1 }}>渲染</Text>
      <Text testID="renderer" style={label()}>{mode.enabled() ? (mode.ready() ? "WGSL" : "准备中") : "静态 SVG"}</Text>
    </View>
    <View style={row}>
      <Switch label="着色器" testID="gpu" checked={mode.enabled()} disabled={!gpu} onChange={mode.select} />
      <Switch label="水面流动" testID="motion" checked={mode.enabled() && !reduceMotion() && mode.animated()}
        disabled={!mode.enabled() || reduceMotion()} onChange={mode.animated.set} />
    </View>
    <Text style={label()}>{mode.failed() ? "着色器未能绘制。已切换到 SVG，可重新开启着色器。" : !gpu ?
      "此环境使用静态 SVG，仍可调整参数和导出。" : reduceMotion() ? "系统已启用减少动态效果。" :
      "导出的 SVG 始终为静态画面，水波细节与着色器略有不同。"}</Text>
  </Scroll>;
}

function Palette(props: { studio: Workspace }) {
  const { scene, edit } = props.studio;
  return <View style={{ gap: 10 }}>
    <Text style={heading()}>风景预设</Text>
    <View style={row}>
      {presets.map(({ name }, i) => (
        <BaseButton testID={"preset-" + i} selected={scene().preset === i} accessibilityLabel={name}
          class="focus-visible:outline-2! focus-visible:outline-ring!"
          style={{ flex: 1, gap: 7 }} onPress={() => edit(initial(i, scene().format))}>
          <View style={{ borderColor: scene().preset === i ? token("primary") : "transparent",
            borderWidth: 2, padding: 2, borderRadius: 9 }}>
            <Svg alt="" xml={artwork(initial(i), true, 320)} aspectRatio={16 / 9} fadeDuration={0}
              style={{ width: "100%", borderRadius: 5 }} />
          </View>
          <Text style={{ ...label(), textAlign: "center", color: token(scene().preset === i ? "primary" : "muted-foreground") }}>{name}</Text>
        </BaseButton>))}
    </View>
  </View>;
}

function Studio() {
  const studio = workspace();
  const { scene, showingCode, edit, mode, output, busy, message } = studio;
  const active = () => presets[scene().preset];
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 920;
  return <View onLayout={layout.onLayout} style={{ flex: 1, backgroundColor: token("background") }}>
    <View style={{ ...row, backgroundColor: token("card"), paddingHorizontal: 18, height: 62, borderBottomWidth: 1, borderColor: token("border") }}>
      <Svg src={logo} alt="" fadeDuration={0} style={{ width: 34, height: 34 }} />
      <Text style={{ ...heading(), flex: 1, fontSize: 18 }}>Maomi Prism</Text>
      <HistoryButton icon="back" name="撤销" disabled={!studio.undo().length} action={studio.back} />
      <HistoryButton icon="forward" name="重做" disabled={!studio.redo().length} action={studio.forward} />
      <View style={{ width: 1, height: 20, backgroundColor: token("border") }} />
      <Button testID="view-code" label={showingCode() ? "返回画布" : "组件代码"} appearance="subtle"
        iconStart={<Icon name={showingCode() ? "close" : "code"} />}
        onPress={() => { message.set(""); showingCode.set(!showingCode()); }} />
      <Button testID="save" label="导出 SVG" disabled={busy()} iconStart={<Icon name="save" color={token("primary-foreground")} />}
        onPress={() => output("svg")} />
    </View>
    <View style={{ flexDirection: "row", flex: 1 }}>
      <View style={{ flex: 1, minWidth: 0, padding: narrow() ? 14 : 24, gap: 16 }}>
        <View style={row}>
          <Text testID="name" style={{ ...heading(), fontSize: 18 }}>{active().name}</Text>
          <Text testID="size" style={{ ...label(), flex: 1 }}>{formats[scene().format].join(" × ")}</Text>
          <If when={!showingCode()}>
            <View style={{ ...row, gap: 0, borderRadius: 6, overflow: "hidden" }}>
              {[active().sun, active().glow, active().mid, active().sky, active().water].map(color =>
                <View style={{ backgroundColor: color, width: 25, height: 18 }} />)}
            </View>
          </If>
          <If when={showingCode()}>
            <Button label="复制完整 TSX" testID="copy" size="small" disabled={busy()} onPress={() => output("copy")} />
          </If>
        </View>
        <If when={!showingCode()}>
          <Preview scene={scene()} mode={mode} move={(x, y) => edit({ x, y })} />
        </If>
        <If when={showingCode()}>
          <Scroll style={{ flex: 1, borderWidth: 1, borderColor: token("border"), borderRadius: 8 }} contentStyle={{ padding: 14 }}>
            <View selectable>
              <Text testID="source" style={{ fontSize: 12, lineHeight: 19, fontFamily: "monospace", color: token("foreground") }}>
                {sample(scene(), mode.enabled() && mode.animated(), true)}
              </Text>
            </View>
          </Scroll>
        </If>
        <Text testID="feedback" accessibilityLiveRegion="polite" style={label()}>
          {message() || (showingCode() ? "预览省略矢量数据，复制时自动补全。" : "点击天空移动日轮，或在右侧调整位置。")}
        </Text>
        <Palette studio={studio} />
      </View>
      <View style={{ width: narrow() ? 268 : 304 }}><Settings studio={studio} /></View>
    </View>
  </View>;
}

mount(() => <Window id="main" title="Maomi Prism" restoreBounds defaultSize={{ width: 1150, height: 820 }}
  minSize={{ width: 680, height: 600 }}><Studio /></Window>);
