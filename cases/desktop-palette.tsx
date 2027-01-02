import * as css from "./desktop-palette.css.ts";
import { computed, effect, signal, Text, token, View } from "nsh";
import { Select, Toggle, useI18n, useLayoutWidth } from "maomi-ui";
import * as samples from "../apps/desktop-studio/Examples";
import { desktopSections } from "./desktop-palette-data";

const surfaces = {
  card: ["卡片", "card-foreground"], background: ["页面", "foreground"], popover: ["浮层", "popover-foreground"],
  muted: ["弱背景", "muted-foreground"], secondary: ["辅助色", "secondary-foreground"], accent: ["强调色", "accent-foreground"],
} as const;
type Surface = keyof typeof surfaces;

export function DesktopPalette(props: { selectedComponent?: string } = {}) {
  const i18n = useI18n();
  const lang = () => i18n.locale().startsWith("zh") ? 0 : 1;
  const layout = useLayoutWidth();
  const width = () => {
    const columns = Math.max(1, Math.min(4, Math.floor((layout.width() + css.grid.gap) / (242 + css.grid.gap))));
    return (layout.width() + css.grid.gap) / columns - css.grid.gap;
  };
  const index = signal(0);
  const surface = signal<Surface>("card");
  const ink = () => token(surfaces[surface()][1]);
  // Show a search hit in the first tile, where it remains visible under the
  // title-bar editor. Recoloring the tiles must preserve their input state.
  effect(() => {
    const selected = props.selectedComponent;
    if (selected) index.set(Math.max(0, desktopSections.findIndex(group => Object.hasOwn(group.examples, selected))));
  });
  const examples = computed(() => {
    const entries = Object.entries(desktopSections[index()].examples);
    const hit = entries.findIndex(([name]) => name === props.selectedComponent);
    if (hit > 0) entries.unshift(...entries.splice(hit, 1));
    return entries;
  });
  return <View testID="desktop-palette" style={css.page} onLayout={layout.onLayout}>
    <View style={css.toolbar}>
      {desktopSections.map((section, i) => <Toggle size="small" testID={"desktop-section-" + i}
        label={section.title[lang()]} pressed={index() === i} onPressedChange={() => index.set(i)} />)}
      <Select<Surface> testID="desktop-surface" size="small" value={surface()}
        accessibilityLabel={["预览背景", "Preview surface"][lang()]}
        items={(Object.keys(surfaces) as Surface[]).map(value => ({ value, title: lang() ? value : surfaces[value][0] }))}
        onChange={value => value && surface.set(value)} />
    </View>
    <View style={css.grid}>
      {examples().map(([name, example]) => {
        const Sample = samples[example];
        return <View testID={"desktop-preview-" + name} style={{ ...css.item, width: width(),
          backgroundColor: token(surface()), borderColor: token(props.selectedComponent === name ? "primary" : "border") }}>
          <Text style={{ ...css.title, color: ink() }}>{name}</Text>
          <View style={css.preview}>{name.endsWith("Skeleton") ? <Sample height={126} /> : <Sample />}</View>
        </View>;
      })}
    </View>
  </View>;
}
