import { computed, signal, Text, token, View } from "nsh";
import { Button as Row } from "nsh/base";
import { currentWindow, isAvailable } from "nsh/desktop";
import { Image, Svg, TextField, ThemeProvider, useLayoutWidth, useTheme } from "maomi-ui";
import { GlassDock, GlassPanel, GlassProvider, GlassSurface, liquidGlass } from "maomi-ui-designs/glass";
import { canMountShader } from "maomi-ui-shader";
import { GlassLens } from "../../cases/glass-lens";
import { scenes, type Focus } from "./Focus";
import icon from "./icon.svg";

const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const;
const dock = scenes.map(scene => ({
  key: scene.id, label: scene.label, testID: "scene-" + scene.id,
  icon: (color: string) => <Svg alt="" fadeDuration={0} style={{ width: 19, height: 19 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path fill="none" stroke="' + color +
      '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="' + scene.path + '"/></svg>'} />,
}));

function Pill(props: { id: string; label: string; active?: boolean; disabled?: boolean; wide?: boolean; press: () => void }) {
  const theme = useTheme();
  const foreground = () => theme.appearance === "highContrast" ? token("foreground") : "#ffffff";
  const background = () => theme.appearance === "highContrast" ? token("background") : "#1917389c";
  return <Row class="focus-visible:outline-2! focus-visible:outline-ring!" testID={props.id}
    accessibilityLabel={props.label} selected={props.wide ? undefined : props.active} disabled={props.disabled} onPress={props.press}
    style={{ alignItems: "center", justifyContent: "center", paddingHorizontal: 17, height: props.wide ? 42 : 36,
      borderRadius: 22, flexGrow: props.wide ? 1 : 0, borderWidth: 1, borderColor: theme.appearance === "highContrast" ? foreground() : "#ffffff5e",
      backgroundColor: props.active ? foreground() : background() }}
    hoverStyle={{ opacity: .86 }} activeStyle={{ opacity: .74 }} disabledStyle={{ opacity: props.active ? 1 : .68 }}>
    <Text style={{ fontSize: props.wide ? 15 : 13, fontWeight: "600",
      color: props.active ? "#18182c" : foreground() }}>{props.label}</Text>
  </Row>;
}

export function FocusDesktop(props: { focus: Focus; controls: () => void }) {
  const f = props.focus;
  const layout = useLayoutWidth();
  const theme = useTheme();
  const win = isAvailable ? currentWindow() : null;
  const contrast = () => theme.appearance === "highContrast";
  const tone = () => f.preset() === "smoke" ? "dark" : "light";
  const ink = () => contrast() ? token("foreground") : tone() === "dark" ? "#ffffff" : "#111526";
  const frame = signal({ width: 900, height: 450 });
  const panel = signal({ width: 400, height: 380 });
  const offset = signal({ x: 0, y: 0 });
  const expanded = signal(true);
  const loaded = signal(false);
  const limits = () => ({
    x: Math.max(0, frame().width - panel().width),
    y: Math.max(0, (frame().height - panel().height) / 2),
  });
  const position = computed(() => ({
    x: Math.min(limits().x, Math.max(0, offset().x)),
    y: Math.min(limits().y, Math.max(-limits().y, offset().y)),
  }));
  const reset = () => offset.set({ x: 0, y: 0 });
  const primary = () => f.running() ? "暂停" : !f.remaining() ? "再来一轮"
    : f.remaining() === f.minutes() * 60 ? "开始专注" : "继续专注";
  const compact = () => layout.width() < 704;
  return <View testID="focus-desktop" onLayout={layout.onLayout} style={{ flex: 1, backgroundColor: "#171a36" }}>
    <If when={!contrast()}>
      <Image src={f.scene().image} alt="" fadeDuration={0} objectFit="cover" onStatusChange={state => loaded.set(state === "loaded")} shape="square"
        style={{ position: "absolute", width: "100%", height: "100%" }} />
    </If>
    <View style={{ flex: 1, paddingHorizontal: compact() ? 22 : 42, paddingVertical: 28, gap: 18,
      backgroundColor: contrast() ? token("background") : "transparent",
      backgroundImage: contrast() ? "none" : "linear-gradient(165deg, #0b0a354d, #0b0a3500 55%, #0b0a3555)" }}>
      <View style={row}>
        <Svg src={icon} alt="" style={{ width: 35, height: 35 }} />
        <Text style={{ flex: 1, color: "#ffffff", fontSize: 18, fontWeight: "600" }}>Maomi Glass</Text>
        <If when={!!(offset().x || offset().y)}>
          <Pill id="focus-center" label="归位" press={reset} />
        </If>
        {win ? <Pill id="focus-fullscreen" label={win.state()?.mode === "fullScreen" ? "退出全屏" : "全屏"}
          press={() => win.setMode(win.state()?.mode === "fullScreen" ? "normal" : "fullScreen")} /> : null}
        <Pill id="focus-controls" label="控制中心" press={props.controls} />
      </View>
      <View style={{ flex: 1, justifyContent: "center" }} onLayout={({ bounds }) => frame.set(bounds.size)}>
        <View style={{ width: "100%", maxWidth: 402 }} onLayout={({ bounds }) => panel.set(bounds.size)}>
          <GlassProvider preset={f.preset()} value={{ fillOpacity: f.opacity() / 100 }}>
            <GlassPanel testID="focus-panel" title={expanded() ? f.status() : f.status() + "    " + f.time()}
              tone={tone()} position={position()} onMove={offset.set} expanded={expanded()} onExpandedChange={expanded.set}
              renderBackdrop={loaded() && canMountShader() && !contrast() ? settings => <GlassLens value={settings} /> : undefined}
              style={{ paddingHorizontal: 28, paddingVertical: 24, alignItems: "stretch" }}>
              <View style={{ width: "100%", alignItems: "center", gap: 15 }}>
                <Text testID="focus-time" style={{ fontSize: 83, fontWeight: "600", color: ink(), lineHeight: 96 }}>{f.time()}</Text>
                <View style={{ height: 4, borderRadius: 2, width: "100%", backgroundColor: ink().slice(0, 7) + "40" }}>
                  <View style={{ height: 4, borderRadius: 2, width: `${(1 - f.remaining() / (f.minutes() * 60)) * 100}%`, backgroundColor: ink() }} />
                </View>
                <View style={row}>
                  {[5, 25, 45].map(n => <Pill id={"duration-" + n} label={n + " 分钟"}
                    active={f.minutes() === n} disabled={f.running()} press={() => f.reset(n)} />)}
                </View>
                <View style={{ width: "100%" }}>
                  <ThemeProvider kits={[liquidGlass]}>
                    <TextField testID="focus-task" accessibilityLabel="本次专注目标" placeholder="这段时间想完成什么？"
                      value={f.task()} onChange={f.task.set} />
                  </ThemeProvider>
                </View>
                <View style={{ ...row, width: "100%" }}>
                  <Pill id="focus-toggle" label={primary()} active wide press={f.toggle} />
                  <Pill id="focus-reset" label="重置" press={() => f.reset()} />
                </View>
              </View>
            </GlassPanel>
          </GlassProvider>
        </View>
      </View>
      <View style={{ ...row, justifyContent: "space-between" }}>
        <If when={!compact()}>
          <GlassSurface tone="dark" material="frosted" settings={{ radius: 24, tint: "#161634", fillOpacity: .68 }}
            style={{ paddingHorizontal: 17, paddingVertical: 10 }}>
            <Text testID="focus-material" style={{ fontSize: 13, color: "#ffffff" }}>{f.material()}</Text>
          </GlassSurface>
        </If>
        <View style={{ flex: 1, maxWidth: 550 }}>
          <GlassDock tone="dark" material="frosted" settings={{ tint: "#161634", fillOpacity: .7 }}
            labelVisibility={compact() ? "selected" : "always"} accessibilityLabel="选择桌面风景"
            items={dock} value={f.scene().id} onValueChange={id => f.scene.set(scenes.find(s => s.id === id)!)} />
        </View>
      </View>
    </View>
  </View>;
}
