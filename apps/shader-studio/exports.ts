import { writeFile } from "fs/promises";
import { FileDialog } from "nsh/desktop";
import { artwork, formats, source, uniforms, type Scene } from "./scene";

export async function saveArt(scene: Scene) {
  const fileName = "prism-" + (scene.preset + 1) + "-" + scene.format.replace(":", "x") + ".svg";
  const path = await FileDialog.saveFile({ fileName, filters: [{ name: "SVG", extensions: ["svg"] }] });
  if (!path) return false;
  await writeFile(path, new TextEncoder().encode(artwork(scene)));
  return true;
}

// Copied source includes the actual vector layers and a static fallback, without imports from the demo.
export function sample(scene: Scene, animated: boolean, preview = false) {
  const [w, h] = formats[scene.format];
  const illustration = (full: boolean) => preview ? '"…"' : JSON.stringify(artwork(scene, full, 1440));
  return `import { platform, reduceMotion, signal } from "nsh";
import { Svg } from "maomi-ui";
import { canMountShader, Shader } from "maomi-ui-shader";

export function PrismLandscape() {
  const enabled = signal(platform.os !== "web" && canMountShader());
  const size = { width: "100%", aspectRatio: ${w} / ${h} } as const;
  return enabled() ? (
    <Shader source={source} style={size} uniforms={parameters}
      frameRate={24} paused={${animated ? "reduceMotion()" : "true"}}
      onError={() => enabled.set(false)}>
      <Svg xml={foreground} alt="山水" style={size} />
    </Shader>
  ) : <Svg xml={still} alt="山水" style={size} />;
}

const parameters = ${JSON.stringify(uniforms(scene), null, 2)};

const source = \`${source}\`;

// ${preview ? "预览省略两段 SVG。复制时会包含完整数据。" : "SVG layers"}
const foreground = ${illustration(false)};
const still = ${illustration(true)};
`;
}
