import { AudioPlayer, cleanup, computed, effect, signal, Text, View, type JSX } from "nsh";
import { FileDialog } from "nsh/desktop";
import {
  Button, Dialog, Image, Menu, Slider, TextField, ThemeProvider, Toolbar, createContext, useI18n, usePageActive, useTheme,
} from "maomi-ui";
import { defineWindow, useWindowManager } from "maomi-ui/platform";
import { canMountShader } from "maomi-ui-shader";
import { GlassLens } from "./glass-lens";
import { softFade } from "maomi-ui-designs/fade";
import { paper } from "maomi-ui-designs/paper";
import {
  GlassDock, GlassFan, GlassPanel, GlassProvider, GlassSurface, createGlassMaterial, liquidGlass, type GlassPreset,
} from "maomi-ui-designs/glass";
// Rendered from the repository's procedural paintScene in docs/glass.html.
import dawn from "./media/vista-0.jpg";
import night from "./media/vista-1.jpg";
import mist from "./media/vista-2.jpg";
import sunset from "./media/vista-3.jpg";

const scenes = [
  { key: "dawn", title: ["霞光湖畔", "Lakeside"], water: "#524478", image: dawn },
  { key: "night", title: ["极光长夜", "Northern lights"], water: "#1d4b61", image: night },
  { key: "mist", title: ["青岚晨雾", "Misty valley"], water: "#34626c", image: mist },
  { key: "sunset", title: ["赤金山谷", "Last light"], water: "#83415c", image: sunset },
];

const workspace = createContext<{ enabled: () => boolean; set(value: boolean): void } | null>(null);
export function GlassWorkspace(props: { children?: JSX.Element }) {
  const enabled = signal(false);
  return <workspace.Provider value={{ enabled, set: enabled.set }}>
    <ThemeProvider kits={enabled() ? [liquidGlass, softFade] : []}>{props.children}</ThemeProvider>
  </workspace.Provider>;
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

function Assistant() {
  const t = copy();
  const open = signal(false);
  return <GlassProvider preset="prism"><View style={{ padding: 24, gap: 14, flex: 1,
    backgroundImage: "linear-gradient(145deg,#222859,#642e73)" }}>
    <GlassSurface interactive style={{ padding: 26, gap: 14 }}>
      <Text style={{ color: "#15203b", fontSize: 19, fontWeight: "600" }}>{t("独立助手", "Assistant")}</Text>
      <TextField testID="assistant-draft" placeholder={t("输入草稿", "Write a draft")} />
      <Button label={t("打开弹窗", "Open dialog")} testID="assistant-open" onPress={() => open.set(true)} />
      <Dialog testID="assistant-dialog" open={open()} title={t("玻璃预览", "Glass preview")}
        onCancel={() => open.set(false)} onConfirm={() => open.set(false)} />
    </GlassSurface>
  </View></GlassProvider>;
}
const assistant = defineWindow({
  name: "glass-preview", kitScope: { inheritKits: false, kits: [liquidGlass, softFade] },
  options: { title: "Maomi Glass", defaultSize: { width: 440, height: 330 } },
  render: () => <Assistant />,
});

export function GlassStudio() {
  const t = copy();
  const manager = useWindowManager();
  const global = workspace();
  const theme = useTheme();
  const current = signal("dawn");
  const scene = computed(() => scenes.find(s => s.key === current())!);
  const preset = signal<GlassPreset>("smoke");
  const opacity = signal(51);
  const position = signal({ x: 0, y: 0 });
  const section = signal("album");
  const expanded = signal(true);
  const optics = signal(true);
  const advanced = () => canMountShader() && optics() && theme.appearance !== "highContrast";
  const local = signal(true);
  const show = signal(false);
  const tools = signal(false);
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
        <Button testID="studio-window" label={t("独立玻璃窗", "Glass window")} onPress={() => manager.open(assistant, undefined)} />
        {global ? <Button testID="studio-global" variant={global.enabled() ? "solid" : "outlined"}
          label={global.enabled() ? t("关闭全局", "Disable globally") : t("全局启用", "Apply globally")}
          onPress={() => { local.set(false); global.set(!global.enabled()); }} /> : null}
      </View>
      <ThemeProvider kits={local() ? [softFade, liquidGlass] : []}>
        <TextField testID="studio-draft" placeholder={t("切换作用域时保留草稿", "Draft survives kit changes")} />
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Button testID="studio-open" label={t("打开弹窗", "Open dialog")} onPress={() => show.set(true)} />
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
