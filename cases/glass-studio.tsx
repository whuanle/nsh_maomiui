import { AudioPlayer, cleanup, computed, effect, signal, Text, View, type JSX } from "nsh";
import { FileDialog } from "nsh/desktop";
import {
  Button, Dialog, Image, Menu, Slider, TextField, ThemeProvider, Toolbar, Tooltip, createContext, useFeedback, useI18n, usePageActive, useTheme,
} from "maomi-ui";
import { canMount, defineWindow, FloatingHandle, FloatingWindow, useWindowManager, WindowTitleBar } from "maomi-ui/platform";
import { canMountShader } from "maomi-ui-shader";
import { GlassLens } from "./glass-lens";
import { softFade } from "maomi-ui-designs/fade";
import { paper } from "maomi-ui-designs/paper";
import {
  GlassDock, GlassFan, GlassFrame, GlassPanel, GlassProvider, GlassSurface, createGlassMaterial, liquidGlass, type GlassPreset,
} from "maomi-ui-designs/glass";
// Rendered from the repository's procedural paintScene in docs/glass.html.
import dawn from "./media/vista-0.jpg";
import night from "../apps/theme-studio/media/vista-1.jpg";
import mist from "../apps/theme-studio/media/vista-2.jpg";
import sunset from "./media/vista-3.jpg";

const scenes = [
  { key: "dawn", title: ["霞光湖畔", "Lakeside"], water: "#524478", image: dawn },
  { key: "night", title: ["极光长夜", "Northern lights"], water: "#1d4b61", image: night },
  { key: "mist", title: ["青岚晨雾", "Misty valley"], water: "#34626c", image: mist },
  { key: "sunset", title: ["赤金山谷", "Last light"], water: "#83415c", image: sunset },
];

type Workspace = {
  enabled: () => boolean; set(value: boolean): void;
  preset: () => GlassPreset; opacity: () => number;
  update(preset: GlassPreset, opacity: number): void;
};
export const useGlassWorkspace = createContext<Workspace | null>(null);
export function GlassWorkspace(props: { children?: JSX.Element }) {
  const enabled = signal(false);
  const preset = signal<GlassPreset>("smoke");
  const opacity = signal(51);
  return <useGlassWorkspace.Provider value={{ enabled, set: enabled.set, preset, opacity,
    update(next, fill) { preset.set(next); opacity.set(fill); } }}>
    <GlassProvider disabled={!enabled()} preset={preset()} value={{ fillOpacity: opacity() / 100 }}>
      <ThemeProvider kits={enabled() ? [liquidGlass, softFade] : []}>{props.children}</ThemeProvider>
    </GlassProvider>
  </useGlassWorkspace.Provider>;
}

function copy() {
  const i18n = useI18n();
  return (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
}

function Clock(props: { ink: string }) {
  const active = usePageActive();
  const time = signal(new Date());
  effect(() => {
    if (!active()) return;
    time.set(new Date());
    const id = setInterval(() => time.set(new Date()), 1000);
    return () => clearInterval(id);
  });
  return <Text style={{ fontSize: 46, fontWeight: "600", color: props.ink, textAlign: "center" }}>
    {[time().getHours(), time().getMinutes(), time().getSeconds()].map(n => String(n).padStart(2, "0")).join(":")}
  </Text>;
}

function Soundscape(props: { ink: string }) {
  const t = copy();
  const name = signal("");
  const playing = signal(false);
  const elapsed = signal(0);
  const active = usePageActive();
  let player: AudioPlayer | undefined;
  let disposed = false;
  cleanup(() => { disposed = true; player?.dispose(); });
  effect(() => { if (!active()) { player?.pause(); playing.set(false); } });
  const error = () => { playing.set(false); name.set(t("音频不可用，请重新选择", "Audio unavailable. Choose another file.")); };
  async function choose() {
    try {
      const path = await FileDialog.openFile();
      if (!path || disposed || !active()) return;
      player?.dispose();
      playing.set(false);
      elapsed.set(0);
      name.set(path.split(/[\\/]/).at(-1)!);
      const next = player = new AudioPlayer(path);
      next.on("progress", () => { if (player === next) elapsed.set(Math.floor(next.currentTime)); });
      next.on("end", () => { if (player === next) playing.set(false); });
      next.on("error", () => { if (player === next) error(); });
    } catch { error(); }
  }
  async function toggle() {
    const current = player;
    if (!current) return;
    try {
      if (playing()) current.pause();
      else await current.play();
      if (!disposed && player === current && active()) playing.set(!playing());
      else current.pause();
    } catch { if (player === current) error(); }
  }
  return <View style={{ gap: 10 }}>
    <Text style={{ color: props.ink, numberOfLines: 1 }}>{(name() || t("本地音景", "Local audio")) + " · " + elapsed() + " s"}</Text>
    <View style={{ flexDirection: "row", gap: 10 }}>
      <Button label={t("选择音频", "Choose audio")} appearance="secondary" onPress={choose} />
      <Button label={playing() ? t("暂停", "Pause") : t("播放", "Play")} disabled={!name()} onPress={toggle} />
    </View>
  </View>;
}

function Assistant(props: { native: boolean }) {
  const t = copy();
  const open = signal(false);
  const theme = useTheme();
  const feedback = useFeedback();
  const local = signal(true);
  const contrast = () => theme.appearance === "highContrast";
  return <GlassProvider preset="prism">
    <If when={props.native}>
      <View macos={{ backdrop: contrast() ? undefined : { material: "titlebar", blending: "withinWindow" } }}
        style={{ backgroundColor: contrast() ? theme.tokens.base : theme.tokens.base.slice(0, 7) + "bb" }}>
        <WindowTitleBar systemControls title="Maomi Glass" testID="assistant-chrome" />
      </View>
    </If>
    <View style={{ padding: 18, flex: 1, backgroundColor: contrast() ? theme.tokens.base : "transparent",
      backgroundImage: contrast() ? "none" : "linear-gradient(145deg,#222859d9,#642e73a0)" }}>
    <GlassFrame testID="assistant-frame" settings={{ fillOpacity: .62 }} toolbar={
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Text style={{ color: theme.tokens.text, flex: 1, fontSize: 16, fontWeight: "600" }}>{t("独立助手", "Assistant")}</Text>
        <Tooltip label={t("仅控制此窗口", "Only this window")} delay={100} testID="assistant-tip">
          <Menu placement="bottom" align="end" trigger={<Button size="small" label={t("选项", "Options")} testID="assistant-menu" />}
            items={[{ id: "notice", testID: "assistant-notice", label: t("发送本窗通知", "Notify this window") },
              { id: "theme", testID: "assistant-theme", label: local() ? t("实色内容", "Solid content") : t("玻璃内容", "Glass content") }]}
            onSelect={id => id === "theme" ? local.set(!local()) :
              feedback.notify.info({ key: "preview", duration: 4, title: t("仅此窗口可见", "Only in this window") })} />
        </Tooltip>
      </View>}>
      <ThemeProvider excludeKits={local() ? [] : ["liquid-glass"]}>
        <View style={{ gap: 14, padding: 16 }}>
          <TextField testID="assistant-draft" placeholder={t("输入草稿", "Write a draft")} />
          <Button label={t("打开弹窗", "Open dialog")} testID="assistant-open" onPress={() => open.set(true)} />
          <Dialog testID="assistant-dialog" open={open()} title={t("玻璃预览", "Glass preview")}
            onCancel={() => open.set(false)} onConfirm={() => open.set(false)} />
        </View>
      </ThemeProvider>
    </GlassFrame>
  </View></GlassProvider>;
}
const assistant = defineWindow({
  name: "glass-preview", kitScope: { inheritKits: false, kits: [liquidGlass, softFade] },
  options: { title: "Maomi Glass", titleBar: { style: "hidden", height: 42, controls: "system" },
    defaultSize: { width: 440, height: 330 }, minSize: { width: 330, height: 265 } },
  render: ({ mode }) => <Assistant native={mode === "native"} />,
});

function Palette(props: { native: boolean; move: (id: string) => void }) {
  const theme = useTheme();
  const t = copy();
  const dark = () => theme.appearance === "dark";
  const native = () => props.native && theme.appearance !== "highContrast";
  return <GlassSurface testID="palette-surface" material="frosted"
    macos={{ backdrop: native() ? { material: "hudWindow", blending: "behindWindow" } : undefined }}
    windows={{ backdrop: native() ? { material: "blur" } : undefined }}
    settings={{ tint: dark() ? "#1a1730" : "#eff2ff", blur: props.native ? 0 : 12, radius: 22, shadow: .06 }}
    fillOpacity={.84} style={{ height: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 11 }}>
    <If when={props.native}>
      <FloatingHandle label={t("移动工具条", "Move toolbar")} testID="palette-grip">
        <Text style={{ color: theme.tokens.text, fontSize: 18, padding: 5 }}>⠿</Text>
      </FloatingHandle>
    </If>
    <Button testID="palette-back" size="small" label={t("上一张", "Previous")} onPress={() => props.move("previous")} />
    <Button testID="palette-next" size="small" label={t("下一张", "Next")} onPress={() => props.move("next")} />
    <Button testID="palette-close" size="small" variant="text" label="×" accessibilityLabel={t("关闭", "Close")}
      onPress={() => props.move("palette")} />
  </GlassSurface>;
}

export function GlassStudio() {
  const t = copy();
  const manager = useWindowManager();
  const feedback = useFeedback();
  const global = useGlassWorkspace();
  const theme = useTheme();
  const current = signal("dawn");
  const scene = computed(() => scenes.find(s => s.key === current())!);
  const preset = signal<GlassPreset>(global?.preset() ?? "smoke");
  const opacity = signal(global?.opacity() ?? 51);
  effect(() => { if (global?.enabled()) global.update(preset(), opacity()); });
  const position = signal({ x: 0, y: 0 });
  const section = signal("album");
  const expanded = signal(true);
  const optics = signal(true);
  const advanced = () => canMountShader() && optics() && theme.appearance !== "highContrast";
  const local = signal(!global?.enabled());
  const show = signal(false);
  const tools = signal(false);
  const palette = signal(false);
  const material = computed(() => createGlassMaterial(preset()));
  // Give the outer film a restrained reflection of the selected image.
  const tint = computed(() => "#" + [1, 3, 5].map(offset => {
    const channel = (color: string) => parseInt(color.slice(offset, offset + 2), 16);
    return Math.round(.78 * channel(material().tint) + .22 * channel(scene().water)).toString(16).padStart(2, "0");
  }).join(""));
  const titles = [["液态", "Liquid"], ["冰雾", "Mist"], ["烟晶", "Smoke"], ["琥珀", "Amber"], ["幻彩", "Prism"]];
  const tone = () => preset() === "smoke" ? "dark" : "light";
  const ink = () => theme.appearance === "highContrast" ? theme.tokens.text : tone() === "dark" ? "#ffffff" : "#111827";
  const presets: GlassPreset[] = ["liquid", "mist", "smoke", "amber", "prism"];
  const cards = computed(() => scenes.map(s => ({
    key: s.key, label: t(s.title[0], s.title[1]), color: s.water,
    artwork: () => <Image src={s.image} alt="" fadeDuration={0} objectFit="cover" style={{ width: "100%", height: "100%" }} />,
  })));
  const items = computed(() => ["album", "clock", "audio"].map((key, i) => ({
    key, label: [t("图集", "Album"), t("时钟", "Clock"), t("音景", "Audio")][i], testID: "studio-" + key,
    icon: (color: string) => <Text style={{ color, fontSize: 16 }}>{["▧", "◷", "♫"][i]}</Text>,
  })));
  const center = () => position.set({ x: 0, y: 0 });
  function navigate(id: string) {
    if (id === "reset") return center();
    if (id === "toolbar") return tools.set(!tools());
    if (id === "palette") return palette.set(!palette());
    const index = scenes.indexOf(scene()) + (id === "next" ? 1 : -1);
    current.set(scenes[(index + scenes.length) % scenes.length].key);
  }
  return <View testID="glass-studio" style={{ gap: 12 }}>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {presets.map((item, i) => <Button label={t(titles[i][0], titles[i][1])} selected={preset() === item}
        testID={"material-" + item} variant={preset() === item ? "solid" : "outlined"} onPress={() => {
          preset.set(item); opacity.set(Math.round(createGlassMaterial(item).fillOpacity * 100));
        }} />)}
    </View>
    <GlassProvider preset={preset()} value={{ fillOpacity: opacity() / 100 }}>
      <View style={{ height: 434, borderRadius: 20, overflow: "hidden", backgroundColor: "#393981", alignItems: "center" }}>
        <Image src={scene().image} alt="" fadeDuration={0} objectFit="cover" style={{ position: "absolute", width: "100%", height: "100%" }} />
        <View style={{ width: "100%", maxWidth: 490, padding: 20, flex: 1, justifyContent: "space-between" }}>
          <GlassPanel testID="studio-panel" title={t("山海之间  ·  拖动标题", "Vista  ·  Drag the title")} tone={tone()}
            settings={{ tint: tint(), blur: expanded() ? material().blur : Math.min(64, material().blur + 14) }}
            renderBackdrop={advanced() ? value => <GlassLens value={value} /> : undefined}
            position={position()} expanded={expanded()} onExpandedChange={expanded.set}
            style={{ padding: 24 }}
            onMove={p => position.set({ x: Math.min(75, Math.max(-75, p.x)), y: Math.min(72, Math.max(-16, p.y)) })}>
            <If when={section() === "album"}><GlassFan items={cards()} testID="vista" value={current()}
              onValueChange={current.set} accessibilityLabel={t("切换风景", "Choose a scene")} /></If>
            <If when={section() === "clock"}><Clock ink={ink()} /></If>
            <If when={section() === "audio"}><Soundscape ink={ink()} /></If>
          </GlassPanel>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1 }}><GlassDock tone={tone()} items={items()} value={section()} onValueChange={section.set}
              material={tools() ? "solid" : undefined} settings={{ tint: tone() === "dark" ? "#19162f" : "#edf3ff" }} fillOpacity={Math.max(.74, opacity() / 100)}
              accessibilityLabel={t("桌面组件", "Widgets")} /></View>
            <Menu placement="top" trigger={<Button testID="studio-more" label="···" accessibilityLabel={t("更多", "More")} />}
              items={[{ id: "reset", label: t("回到中央", "Recenter") }, { id: "next", label: t("下一张", "Next scene") },
                { id: "palette", testID: "studio-palette", label: palette() ? t("关闭桌面工具条", "Close desktop bar") :
                  canMount("Window") ? t("浮到桌面", "Float on desktop") : t("页内工具条", "Inline bar") },
                { id: "toolbar", label: tools() ? t("收起工具栏", "Hide toolbar") : t("悬浮工具栏", "Show toolbar") }]}
              onSelect={navigate} />
          </View>
        </View>
        <If when={tools()}>
          <GlassSurface testID="scene-tools" interactive settings={{ radius: 22, blur: 14, material: "frosted",
            tint: theme.appearance === "dark" ? "#161a27" : "#f7f9ff", fillOpacity: .88 }}
            style={{ position: "absolute", bottom: 84, maxWidth: "96%", padding: 5 }}>
            <Toolbar accessibilityLabel={t("画面操作", "Scene controls")} size="small" variant="text" onAction={navigate}
              items={[{ id: "previous", label: t("上一张", "Previous") }, { id: "next", label: t("下一张", "Next") },
                { id: "reset", label: t("居中", "Center") }, { id: "toolbar", label: t("收起工具栏", "Hide") }]} />
          </GlassSurface>
        </If>
      </View>
      <FloatingWindow id="glass-palette" title={t("图集工具", "Gallery tools")} open={palette()} snap
        defaultSize={{ width: 282, height: 60 }} onOpenChange={event => palette.set(event.open)}
        fallback={<Palette native={false} move={navigate} />}>
        <Palette native move={navigate} />
      </FloatingWindow>
      <Text style={{ color: theme.tokens.text }}>{t("填充不透明度", "Tint opacity") + "   " + opacity() + "%"}</Text>
      <Slider testID="studio-opacity" value={opacity()} min={0} max={100} step={1} accessibilityLabel={t("不透明度", "Opacity")}
        onChange={value => { if (typeof value === "number") opacity.set(value); }} />
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <Button testID="studio-optics" label={t("光学采样", "Optical effects")} disabled={!canMountShader()}
          variant={advanced() ? "solid" : "outlined"} onPress={() => optics.set(!optics())} />
        <Text style={{ color: theme.tokens.textSecondary }}>{advanced()
          ? t("面板使用 Shader 折射与色散，导航共用原生材质。", "Panel uses shader refraction. Dock shares a native material.")
          : t("光学采样未启用，回退为宿主材质、磨砂或实色。", "Optical effects off. Native, frost or solid fallback.")}</Text>
      </View>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Button testID="studio-single" variant="outlined" label={t("仅面板", "Panel only")} onPress={() => { local.set(false); global?.set(false); }} />
        <Button testID="studio-scope" variant={local() ? "solid" : "outlined"} label={t("局部套件", "Local kit")} onPress={() => { local.set(!local()); global?.set(false); }} />
        <Button testID="studio-window" label={t("独立玻璃窗", "Glass window")} onPress={() => manager.open(assistant, undefined, { backdrop: theme.appearance === "highContrast" ? "none" : "sidebar" })} />
        {global ? <Button testID="studio-global" variant={global.enabled() ? "solid" : "outlined"}
          label={global.enabled() ? t("关闭全局", "Disable globally") : t("全局启用", "Apply globally")}
          onPress={() => { local.set(false); global.set(!global.enabled()); }} /> : null}
      </View>
      <ThemeProvider kits={local() ? [softFade, liquidGlass] : []}>
        <TextField testID="studio-draft" placeholder={t("切换作用域时保留草稿", "Draft survives kit changes")} />
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Button testID="studio-open" label={t("打开弹窗", "Open dialog")} onPress={() => show.set(true)} />
          <Button testID="studio-notice" appearance="secondary" label={t("本窗通知", "Notify here")}
            onPress={() => feedback.notify.info({ key: "preview", duration: 6, title: t("主窗口通知", "Main window notice") })} />
          <ThemeProvider excludeKits={["liquid-glass"]}><Button label={t("排除玻璃", "No glass")} onPress={center} /></ThemeProvider>
          <ThemeProvider inheritKits={false} components={paper.components}><Button label={t("纸墨隔离", "Paper")} onPress={center} /></ThemeProvider>
        </View>
        <Dialog testID="studio-dialog" open={show()} title={t("当前作用域", "Current scope")}
          description={t("确认或取消后继续编辑。", "Confirm or cancel to keep editing.")}
          onCancel={() => show.set(false)} onConfirm={() => show.set(false)} />
      </ThemeProvider>
    </GlassProvider>
  </View>;
}
