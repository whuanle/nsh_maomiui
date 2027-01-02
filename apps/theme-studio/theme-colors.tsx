import * as css from "./theme-colors.css.ts";
import { computed, signal, Text, token, View } from "nsh";
import { Button as Tile } from "nsh/base";
import { Button, Select, Switch, Toggle, useI18n, useLayoutWidth, type ThemeAppearance } from "maomi-ui";
import { colors, isHex, radius, resolveVariable } from "../../cases/theme-project";
import { palette } from "../../cases/project-theme";
import { help, Measure, Swatches } from "./theme-inputs";
import { contrast, contrastReport, lockKey, moods, recolor, schemes, seeds, type Mood, type Scheme } from "./theme-palette";
import type { useThemeSession } from "./theme-session";

const labels: Record<string, string> = {
  primary: "主色", "primary-foreground": "主色文字", secondary: "辅助色", "secondary-foreground": "辅助文字",
  background: "背景", foreground: "正文", card: "卡片", "card-foreground": "卡片文字",
  popover: "浮层", "popover-foreground": "浮层文字", accent: "强调色", "accent-foreground": "强调文字",
  muted: "弱背景", "muted-foreground": "次要文字", destructive: "危险操作", "destructive-foreground": "危险操作文字",
  border: "边框", input: "输入框边框", ring: "焦点环",
  "chart-1": "图表 1", "chart-2": "图表 2", "chart-3": "图表 3", "chart-4": "图表 4", "chart-5": "图表 5",
};
const focus = "focus-visible:outline-2! focus-visible:outline-ring! active:opacity-75!";
const selected = () => ({ borderColor: token("primary") });

export function PaletteEditor(props: {
  session: ReturnType<typeof useThemeSession>;
  mode: ThemeAppearance;
  setMode: (mode: ThemeAppearance) => void;
  onMenuChange?: (open: boolean) => void;
}) {
  const i18n = useI18n();
  const layout = useLayoutWidth();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const narrow = () => layout.width() < (i18n.locale().startsWith("zh") ? 340 : 398);
  const { project, selection, state, edit } = props.session;
  const { color, mood, both, locked } = selection;
  const scheme = (): Scheme => props.mode === "dark" ? "dark" : "light";
  const options = () => ({ mode: scheme(), mood: mood(), both: both(), locked: locked() });
  const ink = (mode: Scheme, name: string) => palette(project(), mode)(name);
  const lockedHere = (name: string) => locked().includes(lockKey(scheme(), name));
  const hovered = signal("");
  const report = signal(false);
  const results = computed(() => ({ light: contrastReport(project(), "light"), dark: contrastReport(project(), "dark") }));
  const issues = computed(() => schemes.flatMap(mode => both() || mode === scheme()
    ? results()[mode].filter(item => item.ratio < 4.5 && !locked().includes(lockKey(mode, item.text))) : []));
  const current = () => results()[scheme()].find(item => item.surface === color() || item.text === color());
  const label = (name: string) => t(labels[name], name);
  const resultColor = (base: string) => contrast("#ffffff", base) >= 4.5 ? "#ffffff" : "#000000";
  function change(key: string, value: string | number, group: Scheme | "theme" = scheme()) {
    const theme = project().theme;
    const vars = theme.cssVars;
    const fields = { ...vars[group], [key]: value };
    // A reset may reintroduce a reference that points back to the edited
    // token in the new scheme. Use the original color if that happens.
    if (group !== "theme" && !isHex(resolveVariable(fields, vars.theme, key))) {
      fields[key] = palette(state.value().baseline, group)(key);
    }
    edit({ ...project(), theme: { ...theme, cssVars: { ...vars, [group]: fields } } }, group + key);
  }
  function lock() {
    const key = lockKey(scheme(), color());
    locked.update(list => list.includes(key) ? list.filter(name => name !== key) : [...list, key]);
  }
  function generate(seed?: string) {
    edit(recolor(project(), options(), seed));
  }
  return <View style={css.stack} onLayout={layout.onLayout}>
    <View style={css.row}>
      {schemes.map(mode => <Tile class={focus} testID={"theme-mode-" + mode} selected={props.mode === mode}
        accessibilityLabel={mode === "dark" ? t("深色", "Dark") : t("浅色", "Light")} onPress={() => props.setMode(mode)}
        style={{ ...css.preview(), backgroundColor: ink(mode, "background") }} selectedStyle={selected()}>
        <View style={{ ...css.sample, backgroundColor: ink(mode, "primary") }}>
          <Text style={{ ...css.previewLabel, color: ink(mode, "primary-foreground") }}>Aa</Text>
        </View>
        <Text style={{ ...css.previewLabel, color: ink(mode, "foreground") }}>
          {mode === "dark" ? t("深色", "Dark") : t("浅色", "Light")}
        </Text>
        <If when={props.mode === mode}><Text style={{ ...css.previewLabel, color: ink(mode, "foreground") }}>✓</Text></If>
      </Tile>)}
      <Toggle testID="theme-mode-highContrast" label={t("高对比度", "Contrast")} size="small" variant="filled"
        pressed={props.mode === "highContrast"} onPressedChange={value => props.setMode(value ? "highContrast" : "light")} />
    </View>
    <If when={props.mode === "highContrast"}>
      <Text style={help()}>{t("高对比度预览使用固定配色，当前编辑浅色。", "Contrast uses fixed colors. Editing light mode.")}</Text>
    </If>
    <View style={css.row}>
      {seeds.map(([id, zh, en, seed]) => <Tile testID={"theme-seed-" + id} class={focus} accessibilityLabel={t(zh, en)}
        style={css.seed()} hoverStyle={selected()} onPress={() => generate(seed)}>
        <View style={{ ...css.seedColor, backgroundColor: seed }} />
        <Text style={css.seedLabel()}>{t(zh, en)}</Text>
      </Tile>)}
    </View>
    <View style={css.row}>
      <View style={css.grow}>
        <Select<Mood> testID="theme-mood" size="small" value={mood()} triggerClass="w-full min-w-0!"
          accessibilityLabel={t("配色风格", "Palette style")} onOpenChange={props.onMenuChange}
          items={moods.map((value, i) => ({ value, title: t(["均衡", "鲜明", "柔和"][i], ["Balanced", "Vivid", "Soft"][i]) }))}
          onChange={v => v && mood.set(v)} />
      </View>
      <Switch size="small" testID="theme-both" checked={both()} label={narrow() ? t("双套", "Both") : t("明暗双套", "Both modes")}
        accessibilityLabel={t("同时生成浅色和深色", "Generate both light and dark palettes")} onChange={both.set} />
      <Button size="small" testID="theme-generate" label={narrow() ? t("一键配色", "Generate") : t("主色一键配色", "Generate from primary")}
        accessibilityLabel={t("从主色一键配色", "Generate from primary")} onPress={() => generate("primary")} />
    </View>
    <View style={css.chips}>
      <View style={css.inline}>
        <View style={css.fill}>
          <Text testID="theme-color-caption" style={css.caption()}>
            {t("全局色板", "Palette") + " · " + colors.length + "    " + label(hovered() || color()) + "  " + ink(scheme(), hovered() || color())}
          </Text>
        </View>
        <If when={!!locked().length}>
          <Tile class={focus} testID="theme-unlock-all" onPress={() => locked.set([])}>
            <Text style={css.caption()}>{t("全部解锁", "Unlock all") + " · " + locked().length}</Text>
          </Tile>
        </If>
      </View>
      {[colors.slice(0, 12), colors.slice(12)].map(keys => <View style={css.strip}>
        {keys.map(name => <Tile class={focus} testID={"theme-chip-" + name} selected={color() === name}
          accessibilityLabel={label(name)} accessibilityHint={name} style={css.chip} selectedStyle={selected()}
          hoverStyle={selected()} onMouseEnter={() => hovered.set(name)} onMouseLeave={() => hovered.set("")}
          onPress={() => color.set(name)}>
          <View style={{ ...css.swatch, backgroundColor: ink(scheme(), name) }}>
            <If when={lockedHere(name)}><View style={css.lock} /></If>
          </View>
        </Tile>)}
      </View>)}
    </View>
    <View style={css.row}>
      <View style={css.grow}>
        <Select testID="theme-token" size="small" triggerClass="w-full min-w-0!" value={color()}
          items={colors.map(value => ({ value, title: value }))} onChange={v => v && color.set(v)}
          onOpenChange={props.onMenuChange} accessibilityLabel={t("色彩变量", "Color token")} />
      </View>
      <Toggle testID="theme-lock" size="small" pressed={lockedHere(color())} label={t("锁色", "Lock")}
        accessibilityLabel={t("自动配色时保留此色", "Keep this color during generation")} onPressedChange={lock} />
      <Button size="small" appearance="secondary" label={t("重置", "Reset")} testID="theme-reset-color"
        onPress={() => change(color(), state.value().baseline.theme.cssVars[scheme()][color()])} />
    </View>
    <Swatches id="theme-color" alpha value={ink(scheme(), color())} set={v => change(color(), v)} />
    <View style={css.row}>
      <Button testID="theme-contrast" size="small" appearance="subtle" expanded={report()}
        label={t("文字对比度", "Text contrast") + (current() ? "  " + current()!.ratio.toFixed(2) + " ∶ 1" : "") + (report() ? "  ▴" : "  ▾")}
        onPress={() => report.set(!report())} />
      <If when={!!issues().length}>
        <Button size="small" testID="theme-fix-contrast" appearance="secondary" label={t("修复低对比", "Improve contrast") + " · " + issues().length}
          onPress={() => generate()} />
      </If>
    </View>
    <If when={report()}>
      <View style={css.report()}>
        <Text style={help()}>{t("点击数值调整文字色。修复目标为 4.5 ∶ 1，跳过已锁定文字。", "Pick a value to edit its text. Fix targets 4.5 ∶ 1 and skips locked text.")}</Text>
        <View style={css.inline}>
          <View style={css.fill}><Text style={css.caption()}>{t("背景色", "Surface")}</Text></View>
          <View style={css.result}><Text style={css.caption()}>{t("浅色", "Light")}</Text></View>
          <View style={css.result}><Text style={css.caption()}>{t("深色", "Dark")}</Text></View>
        </View>
        {results().light.map(({surface, text}, index) => <View style={css.inline}>
          <View style={css.fill}><Text style={css.caption()}>{label(surface)}</Text></View>
          {schemes.map(mode => <Tile class={focus} testID={"theme-pair-" + mode + "-" + surface}
            style={{ ...css.result, backgroundColor: results()[mode][index].base }}
            onPress={() => { props.setMode(mode); color.set(text); }}>
            <Text style={{ ...css.previewLabel, color: results()[mode][index].ink }}>Aa</Text>
            <Text style={{ ...css.previewLabel, color: resultColor(results()[mode][index].base) }}>
              {results()[mode][index].ratio.toFixed(2) + (results()[mode][index].ratio < 4.5 ? " !" : "")}
            </Text>
          </Tile>)}
        </View>)}
      </View>
    </If>
    <Measure name={t("全局圆角", "Global radius")} id="theme-radius" max={96} value={radius(project())}
      set={n => change("radius", n + "px", "theme")} reset={() => change("radius", state.value().baseline.theme.cssVars.theme.radius, "theme")} />
  </View>;
}
