import { computed, signal, Text, token, View } from "nsh";
import { currentWindow, isAvailable } from "nsh/desktop";
import { Progress, Svg, TextField, ThemeProvider, useLayoutWidth, useTheme } from "maomi-ui";
import { GlassButton, GlassDock, GlassPanel, GlassProvider, liquidGlass } from "maomi-ui-designs/glass";
import { canMountShader } from "maomi-ui-shader";
import { GlassLens } from "../../cases/glass-lens";
import { dayTitle, scenes, type Focus } from "./Focus";
import { grow, icon, Length, lens, row } from "./UI";

const dock = scenes.map(scene => ({
  key: scene.id, label: scene.label, testID: "scene-" + scene.id,
  icon: (color: string) => <Svg alt="" fadeDuration={0} style={{ width: 19, height: 19 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path fill="none" stroke="' + color +
      '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="' + scene.path + '"/></svg>'} />,
}));

export function FocusDesktop(props: { focus: Focus; loaded: boolean; calendar(): void; tasks(): void }) {
  const f = props.focus;
  const layout = useLayoutWidth();
  const theme = useTheme();
  const win = isAvailable ? currentWindow() : null;
  const full = () => win?.state()?.mode === "fullScreen";
  const contrast = () => theme.appearance === "highContrast";
  const tone = () => contrast() || f.preset() === "smoke" ? "dark" : "light";
  const ink = () => contrast() ? token("foreground") : tone() === "dark" ? "#ffffff" : "#111526";
  const frame = signal({ width: 800, height: 450 });
  const panel = signal({ width: 400, height: 380 });
  const offset = signal({ x: 0, y: 0 });
  const expanded = signal(true);
  const limits = () => ({
    x: Math.max(0, frame().width - panel().width),
    y: Math.max(0, (frame().height - panel().height) / 2),
  });
  const position = computed(() => ({
    x: Math.min(limits().x, Math.max(0, offset().x)),
    y: Math.min(limits().y, Math.max(-limits().y, offset().y)),
  }));
  const reset = () => offset.set({ x: 0, y: 0 });
  const primary = () => f.running() ? "暂停" : !f.remaining() ? "再来一轮" : f.active() ? "继续专注" : "开始专注";
  const compact = () => layout.width() < 605;
  const short = () => frame().height < 440;
  return <View testID="focus-desktop" onLayout={layout.onLayout} style={{ flex: 1, gap: 12, paddingVertical: 4 }}>
    <View style={row}>
      <GlassButton tone="dark" label={dayTitle(f.today())} icon={icon("calendar")} onPress={props.calendar} />
      <View style={grow} />
      <If when={!!(offset().x || offset().y)}>
        <GlassButton tone="dark" testID="focus-center" label="归位" onPress={reset} />
      </If>
      {win ? <GlassButton tone="dark" testID="focus-fullscreen" label={full() ? "退出全屏" : "全屏"}
        icon={icon(full() ? "collapse" : "expand")} iconOnly={compact()} onPress={() => win.setMode(full() ? "normal" : "fullScreen")} /> : null}
    </View>
    <View style={{ flex: 1, justifyContent: "center" }} onLayout={({ bounds }) => frame.set(bounds.size)}>
      <View style={{ width: "100%", maxWidth: 406 }} onLayout={({ bounds }) => panel.set(bounds.size)}>
        <GlassProvider preset={f.preset()} value={{ fillOpacity: f.opacity() / 100 }}>
          <GlassPanel testID="focus-panel" title={expanded() ? f.status() : f.status() + "    " + f.time()}
            tone={tone()} position={position()} onMove={offset.set} expanded={expanded()} onExpandedChange={expanded.set}
            renderBackdrop={props.loaded && canMountShader() && !contrast() ? settings => <GlassLens value={settings} /> : undefined}
            style={{ paddingHorizontal: short() ? 20 : 26, paddingVertical: short() ? 15 : 23, alignItems: "stretch" }}>
            <View style={{ width: "100%", gap: short() ? 10 : 16 }}>
              <Text testID="focus-time" style={{ fontSize: short() ? 68 : 82, fontWeight: "600", textAlign: "center",
                color: ink(), lineHeight: short() ? 78 : 96 }}>{f.time()}</Text>
              <Progress testID="focus-progress" trackClass={tone() === "dark" ? "bg-white/25!" : "bg-black/20!"}
                indicatorClass={tone() === "dark" ? "bg-white!" : "bg-black!"}
                size="small" value={f.elapsed()} max={f.minutes() * 60} />
              <Length tone={tone()} minutes={f.minutes()} disabled={f.running()} change={f.reset} />
              <ThemeProvider kits={[liquidGlass]}>
                <TextField testID="focus-task" accessibilityLabel="本次专注目标" placeholder="这段时间想完成什么？"
                  value={f.task()} maxLength={100} size="large" onChange={f.changeTitle} />
              </ThemeProvider>
              <View style={row}>
                <GlassButton tone={tone()} testID="focus-toggle" label={primary()} icon={icon(f.running() ? "pause" : "play")}
                  size="large" variant="primary" style={grow} onPress={f.toggle} />
                <GlassButton tone={tone()} testID="focus-reset" label="重置" size="large" onPress={() => f.reset()} />
              </View>
              <View style={{ ...row, justifyContent: "space-between" }}>
                <GlassButton tone={tone()} testID="focus-tasks" label={f.linked() ? "查看清单" : "从清单选择"}
                  size="small" variant="ghost" icon={icon("tasks", 15)} onPress={props.tasks} />
                <If when={f.active()}>
                  <GlassButton tone={tone()} testID="focus-finish" label="结束并记录" disabled={!f.elapsed()}
                    size="small" onPress={f.finish} />
                </If>
                <If when={!f.active() && !!f.linked()}>
                  <GlassButton tone={tone()} testID="focus-complete" label={f.linked()?.done ? "已完成" : "完成任务"}
                    icon={icon("check", 15)} size="small" disabled={f.linked()?.done}
                    onPress={() => { const t = f.linked(); if (t) f.save({ ...t, done: true }); }} />
                </If>
                <If when={!f.active() && !f.linked()}>
                  <Text testID="focus-material" style={{ color: ink(), fontSize: 12, fontWeight: "500" }}>{f.material()}</Text>
                </If>
              </View>
            </View>
          </GlassPanel>
        </GlassProvider>
      </View>
    </View>
    <View style={{ width: "100%", maxWidth: 548, alignSelf: "flex-end" }}>
      <GlassDock tone="dark" material="frosted" renderBackdrop={props.loaded ? lens : undefined}
        settings={{ tint: "#161634", radius: 30, fillOpacity: .54, highlight: .45 }}
        labelVisibility={compact() ? "selected" : "always"} accessibilityLabel="选择桌面风景"
        items={dock} value={f.scene().id} onValueChange={f.chooseScene} />
    </View>
  </View>;
}
