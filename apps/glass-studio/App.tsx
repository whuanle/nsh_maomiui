import { colorScheme, mount, Scroll, signal, Text, token, View } from "nsh";
import { Button, createRouter, createThemeEnvironment, Image, RouterView, Switch, ThemeProvider, useLayoutWidth } from "maomi-ui";
import { WindowAdapter, WindowManagerProvider } from "maomi-ui/platform";
import { CopyButton } from "maomi-ui-designs";
import { GlassProvider, GlassSurface } from "maomi-ui-designs/glass";
import { GlassStudio, GlassWorkspace } from "../../cases/glass-studio";
import { FocusDesktop } from "./Desktop";
import { useFocus, type Focus } from "./Focus";

const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const;
const caption = () => ({ fontSize: 13, lineHeight: 20, color: token("muted-foreground") });
const heading = () => ({ color: token("foreground"), fontWeight: "600", fontSize: 16 } as const);

function Preview(props: { focus: Focus; contrast: boolean }) {
  const f = props.focus;
  const dark = () => f.preset() === "smoke";
  const ink = () => props.contrast ? token("foreground") : dark() ? "#ffffff" : "#161830";
  return <View style={{ gap: 12 }}>
    <Text style={heading()}>专注桌面</Text>
    <View style={{ borderRadius: 20, overflow: "hidden", padding: 18, backgroundColor: token("background") }}>
      <If when={!props.contrast}>
        <Image src={f.scene().image} alt="" fadeDuration={0} objectFit="cover"
          style={{ position: "absolute", width: "100%", height: "100%", left: 0, top: 0 }} />
      </If>
      <GlassProvider preset={f.preset()} value={{ fillOpacity: f.opacity() / 100 }}>
        <GlassSurface tone={dark() ? "dark" : "light"} style={{ padding: 22, gap: 10, alignItems: "center" }}>
          <Text style={{ color: ink(), fontWeight: "500", fontSize: 15 }}>{f.status()}</Text>
          <Text style={{ color: ink(), fontWeight: "600", fontSize: 44 }}>{f.time()}</Text>
          <Text style={{ color: ink(), fontSize: 14, numberOfLines: 1 }}>{f.task() || f.scene().label}</Text>
        </GlassSurface>
      </GlassProvider>
    </View>
    <Text testID="preview-material" style={heading()}>
      {(f.global.enabled() ? "全局材质" : "默认材质") + "    " + f.material()}
    </Text>
    <Text style={caption()}>{props.contrast ? "高对比度下使用实色。关闭后将还原所选材质。" : f.global.enabled()
      ? "调节预设和填充不透明度，专注桌面会同步更新。"
      : "点击「全局启用」把左侧材质应用到专注桌面。"}</Text>
    <CopyButton testID="preview-copy" labels={{ idle: "复制桌面材质参数" }} value={
      'createGlassMaterial("' + f.preset() + '", { fillOpacity: ' + f.opacity() / 100 + ' })'} />
  </View>;
}

function Controls(props: {
  focus: Focus; contrast: boolean; dark: boolean; reduced: boolean; back: () => void;
  onContrast(value: boolean): void; onDark(value: boolean): void; onReduced(value: boolean): void;
}) {
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 940;
  return <View style={{ flex: 1, backgroundColor: token("background") }} onLayout={layout.onLayout}>
    <View style={{ ...row, paddingHorizontal: 24, height: 62, borderBottomWidth: 1, borderColor: token("border"),
      backgroundColor: token("card") }}>
      <Text style={{ ...heading(), flex: 1, fontSize: 19 }}>玻璃控制中心</Text>
      <Text style={caption()}>{props.focus.status() + "   " + props.focus.time()}</Text>
      <Button testID="focus-back" label="返回专注桌面" onPress={props.back} />
    </View>
    <Scroll testID="control-scroll" style={{ flex: 1 }} contentStyle={{ width: "100%", alignItems: "center", padding: 22 }}>
      <View style={{ flexDirection: narrow() ? "column" : "row", width: "100%", maxWidth: 1160, gap: 22 }}>
        <View style={{ flex: narrow() ? undefined : 1, minWidth: 0 }}>
          <GlassStudio />
        </View>
        <View style={{ width: narrow() ? "100%" : 306, gap: 18, alignSelf: "flex-start", borderRadius: 20, padding: 18,
          backgroundColor: token("card"), borderWidth: 1, borderColor: token("border") }}>
          <Preview focus={props.focus} contrast={props.contrast} />
          <View style={{ height: 1, backgroundColor: token("border") }} />
          <Text style={heading()}>显示设置</Text>
          <Switch testID="glass-dark" label="深色外观" checked={props.dark} disabled={props.contrast} onChange={props.onDark} />
          <Switch testID="glass-contrast" label="高对比度" checked={props.contrast} onChange={props.onContrast} />
          <Switch testID="glass-motion" label="减少动效" checked={props.reduced} onChange={props.onReduced} />
          <Text style={caption()}>「仅面板」和「局部套件」用于对照控件。打开独立玻璃窗，可以单独调整内容和查看弹窗。</Text>
        </View>
      </View>
    </Scroll>
  </View>;
}

function Workspace(props: ReturnType<typeof settings>) {
  const focus = useFocus();
  const router = createRouter({ routes: { home: "/", controls: "/controls" }, initial: "/" });
  return <RouterView router={router} keepAlive transition="none" pages={{
    home: () => <FocusDesktop focus={focus} controls={() => router.replace("/controls")} />,
    controls: () => <Controls focus={focus} back={() => router.replace("/")}
      dark={props.dark()} contrast={props.contrast()} reduced={props.reduced()}
      onDark={props.dark.set} onContrast={props.contrast.set} onReduced={props.reduced.set} />,
  }} />;
}

function settings() {
  const dark = signal(colorScheme() === "dark");
  const contrast = signal(false);
  const reduced = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: contrast() ? "highContrast" : dark() ? "dark" : "light",
    density: "standard", motion: reduced() ? "reduced" : "normal",
  }));
  return { theme, dark, contrast, reduced };
}

mount(() => {
  const config = settings();
  return <ThemeProvider value={config.theme}>
    <GlassWorkspace>
      <WindowManagerProvider>
        <WindowAdapter id="main" title="Maomi Glass" restoreBounds
          defaultSize={{ width: 1080, height: 796 }} minSize={{ width: 560, height: 600 }}>
          <Workspace {...config} />
        </WindowAdapter>
      </WindowManagerProvider>
    </GlassWorkspace>
  </ThemeProvider>;
});
