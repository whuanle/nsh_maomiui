import { cleanup, computed, lifecycle, platform, reduceMotion, signal, View } from "nsh";
import { Svg, useWindowInfo } from "maomi-ui";
import { canMountShader, Shader } from "maomi-ui-shader";
import { artwork, formats, presets, source, uniforms, type Scene } from "./scene";

export const gpu = platform.os !== "web" && canMountShader();

export function renderer() {
  const enabled = signal(gpu);
  const failed = signal(false);
  const ready = signal(false);
  const animated = signal(false);
  function select(value: boolean) {
    failed.set(false);
    ready.set(false);
    enabled.set(value);
  }
  return { enabled, failed, ready, animated, select };
}
export type Renderer = ReturnType<typeof renderer>;

function Landscape(props: { scene: Scene; mode: Renderer; width: number; height: number }) {
  const { mode } = props;
  const size = () => ({ width: props.width, height: props.height });
  const window = useWindowInfo();
  const paused = () => !mode.animated() || reduceMotion() || lifecycle() === "background" || !!window.state?.minimized;
  const description = () => presets[props.scene.preset].name + " · 山湖风景";
  function ShaderView() {
    let active = true;
    const fail = () => {
      if (!active) return;
      mode.failed.set(true);
      mode.enabled.set(false);
    };
    const timer = setTimeout(fail, 3000);
    cleanup(() => { active = false; clearTimeout(timer); });
    return <Shader testID="prism-shader" source={source} style={size()} uniforms={uniforms(props.scene)}
      paused={paused()} frameRate={24} onReady={() => { clearTimeout(timer); if (active) mode.ready.set(true); }}
      onError={fail}>
      <Svg xml={artwork(props.scene, false, 1440)} alt={description()} fadeDuration={0} style={size()} />
    </Shader>;
  }
  return <View style={{ ...size(), overflow: "hidden", pointerEvents: "none" }}>
    {mode.enabled() ? <ShaderView /> :
      <Svg testID="prism-still" xml={artwork(props.scene, true, 1440)} alt={description()} fadeDuration={0} style={size()} />}
  </View>;
}

export function Preview(props: { scene: Scene; mode: Renderer; move(x: number, y: number): void }) {
  const available = signal({ width: 700, height: 440 });
  const size = computed(() => {
    const [w, h] = formats[props.scene.format];
    const scale = Math.min(available().width / w, available().height / h);
    return { width: Math.round(w * scale), height: Math.round(h * scale) };
  });
  return <View style={{ flex: 1, minHeight: 180, alignItems: "center", justifyContent: "center" }}
    onLayout={event => available.set(event.bounds.size)}>
    <View testID="prism-frame" style={{ ...size(), cursor: "crosshair", backgroundColor: presets[props.scene.preset].sky,
      boxShadow: "0 12px 32px #03011066" }}
      onPress={event => {
        if (event.clickCount === 0) return;
        const x = Math.round(event.position.x / size().width * 100);
        const y = Math.round(event.position.y / size().height * 100);
        props.move(Math.max(10, Math.min(x, 90)), Math.max(10, Math.min(y, 60)));
      }}>
      <Landscape scene={props.scene} mode={props.mode} width={size().width} height={size().height} />
    </View>
  </View>;
}
