import { cleanup, platform, signal, Text, token, View } from "nsh";
import { Button, Slider, Toggle, typography, useI18n, useTheme } from "maomi-ui";
import { Canvas, PlatformGate } from "maomi-ui/platform";
import { canMountShader, ScreenEffect, ScreenTransition, Shader, ShaderEffect, ShaderTransition } from "maomi-ui-shader";

const skies = [
  { zenith: "#181854", horizon: "#fda674", sun: "#fff4a9", ridge: ["#9d5c77", "#573861", "#231d45"] },
  { zenith: "#092547", horizon: "#6cdecf", sun: "#e8ffeb", ridge: ["#277e91", "#19516d", "#102642"] },
  { zenith: "#361961", horizon: "#ef88be", sun: "#ffdfba", ridge: ["#995695", "#623f8a", "#2c2053"] },
];
const landscape = `
struct Uniforms {
  zenith: vec4f, horizon: vec4f, sun: vec4f,
  far: vec4f, middle: vec4f, near: vec4f, altitude: f32
}
fn mountain(x: f32, i: f32) -> f32 {
  let a = x + i * 1.54;
  return 0.62 + i * 0.108 + 0.072 * sin(a * 9.0)
    + 0.045 * sin(a * 22.0 + i) + 0.016 * cos(a * 54.0) + 0.006 * cos(a * 130.0);
}
fn shade(uv: vec2f) -> vec4f {
  let aspect = nsh.size.x / max(1.0, nsh.size.y);
  let distance = length((uv - vec2f(0.68, uniforms.altitude)) * vec2f(aspect, 1.0));
  let px = 1.0 / max(1.0, nsh.size.y);
  var sky = mix(uniforms.zenith, uniforms.horizon, smoothstep(-0.25, 0.76, uv.y));
  sky = mix(sky, uniforms.sun, 0.60 * exp(-distance * 4.0));
  sky = mix(sky, uniforms.sun, 1.0 - smoothstep(0.134, 0.134 + px, distance));
  let drift = uv.x + 0.02 * sin(nsh.time * 0.55);
  let farY = mountain(drift, 0.0);
  let midY = mountain(drift, 1.0);
  let nearY = mountain(uv.x, 2.0);
  sky = mix(sky, uniforms.far, smoothstep(farY, farY + px, uv.y));
  sky = mix(sky, uniforms.middle, smoothstep(midY, midY + px, uv.y));
  return mix(sky, uniforms.near, smoothstep(nearY, nearY + px, uv.y));
}`;
const monochrome = `
fn shade(uv: vec2f) -> vec4f {
  let input = sample_content(uv);
  let y = dot(input.rgb, vec3f(0.2126, 0.7152, 0.0722));
  return vec4f(mix(input.rgb, vec3f(y), nsh.progress), input.a);
}`;
const reveal = `
fn shade(uv: vec2f) -> vec4f {
  let edge = 0.80 * uv.x + 0.20 * uv.y;
  let t = smoothstep(edge, edge + 0.16, 1.16 * nsh.progress);
  return mix(sample_from(uv), sample_to(uv), t);
}`;

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
const frame = { height: 240, borderRadius: 12, overflow: "hidden" } as const;
const body = () => ({ ...typography.body, color: token("foreground") });

export function ShaderGallery() {
  const theme = useTheme();
  const lang = useI18n();
  const t = (zh: string, en: string) => lang.locale().startsWith("zh") ? zh : en;
  const names = () => [t("晚霞", "Sunset"), t("海风", "Sea breeze"), t("暮紫", "Twilight")];
  const scene = signal(0);
  const altitude = signal(40);
  const paused = signal(true);
  const gray = signal(false);
  const surface = signal(false);
  const canvasOnly = signal(false);
  const failed = signal(false);
  const ready = signal(false);
  const sky = () => skies[scene()];
  const gpu = () => platform.os !== "web" && canMountShader();
  const usingShaders = () => gpu() && !failed() && !canvasOnly();
  const reset = () => {
    paused.set(true);
    surface.set(false);
    gray.set(false);
    scene.set(0);
    altitude.set(40);
    canvasOnly.set(false);
    failed.set(false);
  };

  // A static equivalent, drawn only on hosts without a usable shader renderer or by explicit choice.
  function Still() {
    return (
      <Canvas testID="shader-canvas" accessible role="image" accessibilityLabel={names()[scene()]} style={frame}
        draw={(cx, { width, height }) => {
          if (width <= 0 || height <= 0) return;
          const palette = sky();
          const colors = cx.createLinearGradient(0, 0, 0, height * 0.76);
          colors.addColorStop(0, palette.zenith);
          colors.addColorStop(1, palette.horizon);
          cx.fillStyle = colors;
          cx.fillRect(0, 0, width, height);
          const sunX = width * 0.68;
          const sunY = height * altitude() / 100;
          const light = cx.createRadialGradient(sunX, sunY, 0, sunX, sunY, height * 0.6);
          light.addColorStop(0, palette.sun + "90");
          light.addColorStop(1, palette.sun + "00");
          cx.fillStyle = light;
          cx.fillRect(0, 0, width, height);
          cx.fillStyle = palette.sun;
          cx.beginPath();
          cx.arc(sunX, sunY, height * 0.134, 0, Math.PI * 2);
          cx.fill();
          palette.ridge.forEach((color, i) => {
            cx.fillStyle = color;
            cx.beginPath();
            cx.moveTo(0, height);
            for (let p = 0; p <= 320; p++) {
              const a = p / 320 + i * 1.54;
              const y = 0.62 + i * 0.108 + 0.072 * Math.sin(a * 9) + 0.045 * Math.sin(a * 22 + i)
                + 0.016 * Math.cos(a * 54) + 0.006 * Math.cos(a * 130);
              cx.lineTo(p / 320 * width, y * height);
            }
            cx.lineTo(width, height);
            cx.closePath();
            cx.fill();
          });
        }} />
    );
  }
  function Landscape() {
    // Some hosts report shader support without returning either first-frame callback.
    const timeout = setTimeout(() => { if (!ready()) failed.set(true); }, 3000);
    cleanup(() => clearTimeout(timeout));
    return (
      <ShaderTransition testID="shader-transition" source={reveal} value={scene()} duration={700} style={frame}>
        <ShaderEffect testID="shader-effect" source={monochrome} progress={gray() ? 1 : 0} style={frame}>
          <Shader testID="shader-fill" style={frame} accessible role="image" accessibilityLabel={names()[scene()]}
            source={landscape} paused={paused()} frameRate={24}
            uniforms={{ zenith: sky().zenith, horizon: sky().horizon, sun: sky().sun, altitude: altitude() / 100,
              far: sky().ridge[0], middle: sky().ridge[1], near: sky().ridge[2] }}
            onReady={() => { clearTimeout(timeout); ready.set(true); }} onError={() => { ready.set(false); failed.set(true); }} />
        </ShaderEffect>
      </ShaderTransition>
    );
  }
  return (
    <View testID="shader-gallery" style={{ gap: theme.metrics.panel }}>
      <View style={row}>
        <Text style={{ ...typography.heading, color: token("foreground"), flex: 1 }}>{t("山色实验室", "Ridge light")}</Text>
        <Button testID="shader-reset" size="small" appearance="secondary" label={t("重置", "Reset")} onPress={reset} />
      </View>
      <View style={{ ...frame, backgroundColor: sky().zenith }}>
        <If when={usingShaders()}><Landscape /></If>
        <If when={!usingShaders()}>
          <PlatformGate feature="Canvas" render={() => <Still />}
            fallback={<Text style={{ padding: 18, color: "#ffffff" }}>{t("此宿主不支持图形预览", "Preview unavailable on this host")}</Text>} />
        </If>
      </View>
      <View style={row}>
        {skies.map((_, i) => (
          <Button testID={"shader-scene-" + i} label={names()[i]} appearance={scene() === i ? "primary" : "secondary"}
            onPress={() => scene.set(i)} />
        ))}
        <View style={{ flex: 1 }} />
        <Text testID="shader-status" style={body()}>{names()[scene()] + "   ·   " +
          (usingShaders() ? (ready() ? "WGSL" : t("准备中", "Starting")) : "Canvas")}</Text>
      </View>
      <View style={{ gap: 12, padding: theme.metrics.panel, backgroundColor: token("card"), borderWidth: 1,
        borderColor: token("border"), borderRadius: 10 }}>
        <View style={row}>
          <Text style={body()}>{t("日轮位置", "Sun position") + "   " + altitude() + "%"}</Text>
          <View style={{ flex: 1, minWidth: 140 }}>
            <Slider testID="shader-altitude" accessibilityLabel={t("日轮位置", "Sun position")}
              min={18} max={68} step={1} showValue={false} value={altitude()}
              onChange={n => { if (typeof n === "number") altitude.set(n); }} />
          </View>
        </View>
        <View style={row}>
          <Toggle testID="shader-motion" disabled={!usingShaders()} label={t("山脊移动", "Motion")} pressed={!paused() && usingShaders()}
            onPressedChange={on => paused.set(!on)} />
          <Toggle testID="shader-gray" disabled={!usingShaders()} label={t("画面灰度", "Grayscale")}
            pressed={gray() && usingShaders()} onPressedChange={gray.set} />
          <Toggle testID="shader-screen" disabled={!usingShaders()} label={t("整窗效果", "Whole window")}
            pressed={surface() && usingShaders()} onPressedChange={surface.set} />
          <Toggle testID="shader-fallback" disabled={!gpu() || failed()} label="Canvas" pressed={!usingShaders()}
            onPressedChange={on => { surface.set(false); canvasOnly.set(on); ready.set(false); }} />
        </View>
        <Text testID="shader-note" style={{ ...typography.body, color: token("muted-foreground") }}>
          {usingShaders()
            ? surface()
              ? t("整窗灰度已启用。切换场景时整个窗口一起过渡，关闭开关即可恢复。", "The whole window is muted. Switch scenes to transition it, or toggle off to restore.")
              : t("切换场景可查看斜向过渡。整窗效果会同时影响窗口内的其他内容。", "Change scenes for a diagonal wipe. Whole window also affects other content in this window.")
            : failed()
              ? t("未能绘制首帧，已使用静态画布。重置可以重试。", "No first frame. Showing a static canvas. Reset to retry.")
              : t("静态预览可切换场景和日轮位置。动态滤镜与转场需要支持 GPU 着色器的原生宿主。", "Static preview supports scenes and sun position. Filters and transitions require a native GPU renderer.")}
        </Text>
      </View>
      <If when={usingShaders() && surface()}>
        <ScreenEffect source={monochrome} progress={0.72} />
        <ScreenTransition source={reveal} value={scene()} duration={900} />
      </If>
    </View>
  );
}
