import * as css from "./glass.css.ts";
import { computed, signal, Text, token, View } from "nsh";
import { Select, Slider, Svg, Switch, useI18n, useTheme } from "maomi-ui";
import { GlassButton, GlassDock, GlassSegmented, GlassSidebar, GlassSurface, type GlassMaterial } from "maomi-ui-designs/glass";

const scenes = [
  { key: "dawn", name: ["日出", "Dawn"], title: ["晨光海岸", "First light"], time: "06:18",
    sky: ["#46489a", "#f6919f", "#ffe6ab"], sun: "#fff4c7", water: "#454a9e", x: 342,
    icon: "M3 17h18M5 21h14M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2M21 6l-2 2" },
  { key: "noon", name: ["午后", "Day"], title: ["晴空浅湾", "Blue lagoon"], time: "14:05",
    sky: ["#327da5", "#7cddd2", "#fcf4b0"], sun: "#fffdda", water: "#03688e", x: 146,
    icon: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1" },
  { key: "night", name: ["夜晚", "Night"], title: ["月下群岛", "Moonlit isles"], time: "21:32",
    sky: ["#151543", "#5651b7", "#bc94fb"], sun: "#c9eaff", water: "#202166", x: 302,
    icon: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z" },
];

function landscape(scene: typeof scenes[number]) {
  const [top, middle, bottom] = scene.sky;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="380" viewBox="0 0 480 380">
    <defs>
      <linearGradient id="sky" x2="0%" y2="100%"><stop stop-color="${top}"/><stop offset=".62" stop-color="${middle}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <linearGradient id="water" x2="0%" y2="100%"><stop stop-color="${middle}"/><stop offset="1" stop-color="${scene.water}"/></linearGradient>
    </defs>
    <path fill="url(#sky)" d="M0 0H480V230H0Z"/>
    <circle cx="${scene.x}" cy="132" r="99" fill="${scene.sun}" opacity=".09"/>
    <circle cx="${scene.x}" cy="132" r="74" fill="${scene.sun}" opacity=".18"/>
    <circle cx="${scene.x}" cy="132" r="55" fill="${scene.sun}"/>
    <path fill="${scene.water}" opacity=".36" d="M0 130Q62 124 132 159T264 177L345 212 480 106V231H0Z"/>
    <path fill="${scene.water}" opacity=".67" d="M0 164L65 174 120 161 220 199 261 208 312 201 384 172 480 142V226H0Z"/>
    <path fill="url(#water)" d="M0 218H480V380H0Z"/>
    <path stroke="${scene.sun}" stroke-width="3" opacity=".75" stroke-linecap="round" transform="translate(${scene.x} 218)"
      d="M-52 4h100M-29 11h59M-25 18h47M-32 29h62M-12 37h32M-26 50h43M-12 61h22M-6 78h15"/>
    <path fill="${scene.water}" d="M0 185L82 199 122 215 178 227 44 247 0 264ZM480 195L427 208 390 236 331 249 480 262Z"/>
    <path fill="#101b48" opacity=".74" d="M480 225L428 249 361 275 277 290 480 307ZM0 270L76 282 103 302 261 347 320 380H0Z"/>
  </svg>`;
}

export function GlassExample() {
  const i18n = useI18n();
  const theme = useTheme();
  const copy = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const dark = signal(false);
  const material = signal<GlassMaterial>("frosted");
  const blur = signal(22);
  const fill = signal(54);
  const selected = signal("dawn");
  const placement = signal("bottom");
  const sidebar = () => placement() === "left";
  const scene = computed(() => scenes.find(s => s.key === selected())!);
  const solid = () => material() === "solid" || theme.appearance === "highContrast";
  const ink = () => theme.appearance === "highContrast" ? token("foreground") : dark() ? "#ffffff" : "#141936";
  const items = computed(() => scenes.map(s => ({
    key: s.key, testID: "glass-" + s.key, label: copy(s.name[0], s.name[1]),
    icon: (color: string) => <Svg alt="" fadeDuration={0} style={css.svg}
      xml={`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="${s.icon}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`} />,
  })));
  return (
    <View testID="glass-example" style={css.glass()}>
      <View style={css.surface}>
        <Svg xml={landscape(scene())} alt="" fadeDuration={0} objectFit="cover"
          style={css.backdrop} />
        <View style={css.inset}>
          <View style={css.heading}>
            <Text style={css.title}>MAOMI   /   VISTA</Text>
            <GlassButton testID="glass-next" tone="dark" size="small" label={copy("下一景", "Next")}
              onPress={() => selected.set(scenes[(scenes.indexOf(scene()) + 1) % scenes.length].key)} />
          </View>
          <View style={css.stage}>
            <If when={sidebar()}>
              <GlassSidebar compact testID="glass-sidebar" items={items()} value={selected()} onValueChange={selected.set}
                material={material()} tone={dark() ? "dark" : "light"} blur={blur()} fillOpacity={fill() / 100}
                accessibilityLabel={copy("时段", "Time of day")} />
            </If>
            <GlassSurface testID="glass-panel" material={material()} tone={dark() ? "dark" : "light"}
              fillOpacity={fill() / 100} blur={blur()} style={css.glassPanel}>
              <Text style={{ ...css.eyebrow, color: ink() }}>{copy("海岸观景台", "Coastal lookout")}</Text>
              <Text style={{ ...css.reading, color: ink() }}>{scene().time}</Text>
              <Text style={{ ...css.label, color: ink() }}>{copy(scene().title[0], scene().title[1])}</Text>
            </GlassSurface>
          </View>
          <If when={!sidebar()}>
            <GlassDock testID="glass-dock" items={items()} value={selected()} onValueChange={selected.set}
              material={material()} tone={dark() ? "dark" : "light"} blur={blur()} fillOpacity={fill() / 100}
              accessibilityLabel={copy("时段", "Time of day")} />
          </If>
        </View>
      </View>
      <GlassSegmented testID="glass-placement" value={placement()} onValueChange={placement.set}
        accessibilityLabel={copy("导航位置", "Navigation")}
        items={[{ key: "bottom", testID: "glass-bottom", label: copy("底部导航", "Bottom dock") },
          { key: "left", testID: "glass-left", label: copy("左侧菜单", "Sidebar") }]} />
      <View style={css.actions}>
        <View style={css.column}>
          <Select testID="glass-material" accessibilityLabel={copy("材质", "Material")} value={material()}
            onChange={value => {
              if (!value) return;
              material.set(value);
              fill.set(value === "clear" ? 28 : 54);
              blur.set(value === "clear" ? 10 : 22);
            }}
            items={[
              { value: "frosted", title: copy("磨砂", "Frosted") },
              { value: "clear", title: copy("清透", "Clear") },
              { value: "liquid", title: copy("液态玻璃", "Liquid") },
              { value: "solid", title: copy("不透明", "Solid") },
            ]} />
        </View>
        <Switch testID="glass-dark" label={copy("深色", "Dark")} checked={dark()} onChange={dark.set} />
      </View>
      <View style={css.settings}>
        <View style={css.field}>
          <Text style={css.foreground()}>{copy("背景模糊", "Backdrop blur") + "   " + (solid() ? 0 : blur())}</Text>
          <Slider testID="glass-blur" accessibilityLabel={copy("背景模糊", "Backdrop blur")} disabled={solid()}
            min={0} max={64} step={1} value={solid() ? 0 : blur()} onChange={n => { if (typeof n === "number") blur.set(n); }} />
        </View>
        <View style={css.field}>
          <Text style={css.foreground()}>{copy("填充不透明度", "Tint opacity") + "   " + (solid() ? 100 : fill()) + "%"}</Text>
          <Slider testID="glass-fill" accessibilityLabel={copy("填充不透明度", "Tint opacity")} disabled={solid()}
            min={0} max={100} step={1} value={solid() ? 100 : fill()} onChange={n => { if (typeof n === "number") fill.set(n); }} />
        </View>
      </View>
    </View>
  );
}
