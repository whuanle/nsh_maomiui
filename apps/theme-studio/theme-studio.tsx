import { computed, reduceMotion, signal, Text, token, View } from "nsh";
import { Button, Select, Switch, TextField, ThemeProvider, Toggle, typography, useI18n, useTheme,
  type ThemeAppearance, type ThemePreset } from "maomi-ui";
import { CopyButton } from "maomi-ui-designs";
import { canMountShader } from "maomi-ui-shader";
import { colors, differences, exportProject, gradient, newProject, radius, targets, type Design, type Output,
  type Override, type Project, type Stop, type Target } from "../../cases/theme-project";
import { dialogs, readTheme, useThemeSession, writeTheme, type ThemeFiles } from "./theme-session";
import { ThemePreview, type Backdrop } from "./theme-preview";
import { palette } from "../../cases/project-theme";
import { help, label, Measure, row, Swatches } from "./theme-inputs";

type Section = "color" | "shape" | "override" | "glass" | "gradient" | "motion" | "file";
const items = (names: readonly string[]) => names.map(value => ({ value, title: value }));
const card = () => ({ padding: 16, borderWidth: 1, borderColor: token("border"), backgroundColor: token("card"), borderRadius: 14, gap: 12 });

export function ThemeStudio(props: { files?: ThemeFiles } = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const host = useTheme();
  const session = useThemeSession();
  const { state, edit } = session;
  const initial = () => state.value().baseline;
  const project = () => state.value().current;
  const design = () => project().design;
  const defaults = () => initial().design;
  const section = signal<Section>("color");
  const mode = signal<ThemeAppearance>("light");
  const scheme = () => mode() === "dark" ? "dark" : "light";
  const color = signal("primary");
  const target = signal<Target>("Dialog");
  const slot = signal<Exclude<keyof Override, "radius">>("background");
  const selected = () => design().overrides[target()];
  const reduced = signal(false);
  const previewReduced = () => host.motion === "reduced" || reduced();
  const motionHint = () => reduceMotion() ? t("系统已开启", "On in system settings")
    : host.motion === "reduced" ? t("应用已开启", "On in app settings") : undefined;
  const original = signal(false);
  const single = signal(false);
  const background = signal<Backdrop>("solid");
  const stopIndex = signal(1);
  const index = () => Math.min(stopIndex(), design().stops.length - 1);
  const stop = () => design().stops[index()];
  const status = signal("");
  const busy = signal(false);
  const input = signal("");
  const format = signal<Output>("patch");
  const pending = signal<ReturnType<typeof session.preview> | null>(null);
  const changed = computed(() => differences({ baseline: initial(), current: initial() }, project()));
  const output = computed(() => exportProject(state.value(), format()));
  const fields = () => ([
    ["color", t("颜色", "Colors")], ["shape", t("排版", "Layout")], ["override", t("覆盖", "Overrides")],
    ["glass", t("玻璃", "Glass")], ["gradient", t("渐变", "Gradient")], ["motion", t("动效", "Motion")], ["file", t("文件", "Files")],
  ] as const);
  function patch(part: Partial<Design>, field?: string) {
    edit({ ...project(), design: { ...design(), ...part } }, field);
  }
  function changeColor(key: string, value: string | number, group: "theme" | "light" | "dark" = scheme()) {
    const theme = project().theme;
    const vars = theme.cssVars;
    edit({ ...project(), theme: { ...theme, cssVars: { ...vars, [group]: { ...vars[group], [key]: value } } } }, group + key);
  }
  function local(key: keyof Override, value?: string | number) {
    const override = { ...selected(), [key]: value };
    if (value === undefined) delete override[key];
    patch({ overrides: { ...design().overrides, [target()]: override } }, value === undefined ? "" : target() + key);
  }
  function updateStop(value: Partial<Stop>) {
    patch({ stops: design().stops.map((entry, i) => i === index() ? { ...entry, ...value } : entry) },
      "stop-" + index() + Object.keys(value)[0]);
  }
  function rename(name: string, source = project()) {
    if (name.trim()) edit({ ...source, theme: { ...source.theme, name: name.slice(0, 80) } }, "name");
  }
  function load(preset: ThemePreset) {
    const project = newProject(preset);
    session.commit({ baseline: project, current: project });
    status.set("");
  }
  function inherited() {
    const label = slot() === "text";
    return palette(project(), scheme())(target() === "Button" ? (label ? "primary-foreground" : "primary") : (label ? "foreground" : "card"));
  }
  const glass = () => design().glass;
  const tune = (value: Partial<Design["glass"]>) => patch({ glass: { ...glass(), ...value } }, "glass." + Object.keys(value)[0]);
  const capable = () => canMountShader() && mode() !== "highContrast" && glass().material !== "solid";
  const optics = () => capable()
    ? t("maomi-ui-shader 可用，开启后实时采样背景。", "Backdrop sampling is available with maomi-ui-shader.")
    : t("光学层不可用，回退到原生磨砂或高对比度实色。", "Optics unavailable. Using native frost or solid high contrast.");
  function stage(direction: "merge" | "replace") {
    pending.set(null);
    try {
      pending.set(session.preview(input(), direction));
      status.set(direction === "merge" ? t("将合并到草稿", "Merge into draft") : t("将替换并设为新基准", "Replace and set as baseline"));
    } catch (error) { status.set(t("导入失败，草稿未变 · ", "Import failed. Draft kept · ") + String(error).slice(0, 140)); }
  }
  async function transfer(save: boolean) {
    if (busy()) return;
    busy.set(true);
    try {
      const files = props.files ?? dialogs;
      if (save) {
        if (await writeTheme(files, state.value(), format())) status.set(t("导出成功", "Exported"));
      } else {
        const result = await readTheme(files);
        if (result !== null) { input.set(result); stage("merge"); }
      }
    } catch (error) {
      status.set(t("文件操作失败，可使用文本框 · ", "File action failed. Try the text field · ") + String(error).slice(0, 120));
    } finally { busy.set(false); }
  }
  function Colors() {
    return <View style={{ gap: 12 }}>
      <View style={row}>
        <View style={{ flex: 1 }}>
          <Select value={color()} items={items(colors)} onChange={v => v && color.set(v)} accessibilityLabel={t("色彩变量", "Color token")} />
        </View>
        <Button size="small" appearance="secondary" label={t("重置", "Reset")}
          onPress={() => changeColor(color(), initial().theme.cssVars[scheme()][color()])} />
      </View>
      <Swatches id="theme-color" alpha value={palette(project(), scheme())(color())} set={value => changeColor(color(), value)} />
      <Text style={help()}>{scheme() + " / " + color() + "    " + project().theme.cssVars[scheme()][color()]}</Text>
      <If when={mode() === "highContrast"}><Text style={help()}>{t("高对比度预览使用固定配色，当前编辑浅色。", "Contrast uses fixed colors. Editing light mode.")}</Text></If>
      <Measure name={t("全局圆角", "Global radius")} id="theme-radius" max={96} value={radius(project())}
        set={n => changeColor("radius", n + "px", "theme")} reset={() => changeColor("radius", initial().theme.cssVars.theme.radius, "theme")} />
    </View>;
  }
  function Shape() {
    return <View style={{ gap: 10 }}>
      <View style={row}>
        <Select value={design().density} items={items(["compact", "standard", "comfortable"])} accessibilityLabel={t("密度", "Density")}
          onChange={v => v && patch({ density: v as Design["density"] })} />
        <Select value={design().weight} items={items(["400", "500", "600", "700"])} accessibilityLabel={t("字重", "Weight")}
          onChange={v => v && patch({ weight: v as Design["weight"] })} />
      </View>
      {([["gap", t("间距", "Gap"), 0, 36], ["border", t("边框", "Border"), 0, 6],
        ["fontSize", t("字号", "Type size"), 10, 28], ["lineHeight", t("行高", "Line height"), 12, 48]] as const)
        .map(([key, title, min, max]) => {
          const change = (n: number) => patch({ [key]: n, lineHeight: key === "lineHeight" ? Math.max(design().fontSize, n) :
            Math.max(design().lineHeight, key === "fontSize" ? n : design().fontSize) }, key);
          return <Measure id={"theme-" + key} name={title} value={design()[key]} min={min} max={max}
            set={change} reset={() => change(defaults()[key])} />;
        })}
    </View>;
  }
  function Overrides() {
    return <View style={{ gap: 12 }}>
      <View style={row}>
        {targets.map(name => <Toggle label={name} testID={"theme-target-" + name} size="small" pressed={target() === name}
          onPressedChange={() => { target.set(name); slot.set("background"); }} />)}
      </View>
      <Measure name={target() + t(" 圆角", " radius")} id="theme-override" max={96} value={radius(project(), target())}
        set={value => local("radius", value)} reset={() => local("radius")} />
      <Text testID="theme-inherits" style={help()}>{(selected().radius === undefined ? t("继承全局", "Inherited") : t("本地覆盖", "Local override"))
        + "  " + radius(project(), target()) + " px   /   " + t("全局 ", "Global ") + radius(project()) + " px"}</Text>
      <View style={row}>
        <Select value={slot()} accessibilityLabel={t("部位与状态", "Part and state")}
          items={items(target() === "Dialog" ? ["background", "text"] : ["background", "text", "hover", "disabled"])}
          onChange={v => v && slot.set(v as ReturnType<typeof slot>)} />
        <Button size="small" appearance="secondary" label={t("清除覆盖", "Clear override")} onPress={() => local(slot())} />
      </View>
      <Text style={help()}>{(selected()[slot()] ? t("本地覆盖", "Local") : t("继承默认", "Default")) + " · " + (selected()[slot()] ?? inherited())}</Text>
      <Swatches id="theme-part" value={selected()[slot()] ?? inherited()} alpha set={v => local(slot(), v)} />
    </View>;
  }
  function Glass() {
    return <View style={{ gap: 9 }}>
      <View style={row}>
        <Switch testID="theme-glass-dialog" label={t("弹窗玻璃", "Glass dialog")} checked={design().glassDialog}
          onChange={value => patch({ glassDialog: value })} />
        <Switch testID="theme-optics" label={t("光学采样", "Optics")} disabled={!capable()} checked={design().optics}
          onChange={value => patch({ optics: value })} />
      </View>
      <Text style={help()}>{optics()}</Text>
      <Swatches id="theme-tint" value={glass().tint} set={tint => tune({ tint })} />
      {([["fillOpacity", t("填充不透明度", "Tint opacity"), 100, 100], ["blur", t("模糊", "Blur"), 64, 1],
        ["highlight", t("边缘高光", "Rim"), 100, 100], ["shadow", t("阴影", "Shadow"), 100, 100],
        ["refraction", t("折射", "Refraction"), 80, 1], ["dispersion", t("色散", "Dispersion"), 18, 1]] as const)
        .map(([key, name, max, factor]) => <Measure id={"theme-" + key} name={name} value={Math.round(glass()[key] * factor)}
          max={max} unit={factor === 100 ? "%" : " px"} set={n => tune({ [key]: n / factor })} reset={() => tune({ [key]: defaults().glass[key] })} />)}
    </View>;
  }
  function Gradient() {
    return <View style={{ gap: 10 }}>
      <View style={{ height: 44, borderRadius: 8, backgroundColor: token("secondary"), backgroundImage: gradient(design()) }} />
      <View style={row}>
        {(["linear", "radial", "none"] as const).map(value => <Toggle size="small" label={value} testID={"theme-" + value}
          pressed={design().gradient === value} onPressedChange={() => patch({ gradient: value })} />)}
      </View>
      <If when={design().gradient === "linear"}>
        <Measure id="theme-angle" name={t("方向", "Angle")} max={360} unit="°" value={design().angle} set={angle => patch({ angle }, "angle")} />
      </If>
      <View style={row}>
        <Text style={label()}>{t("色标", "Stop")}</Text>
        {design().stops.map((_, i) => <Toggle size="small" label={String(i + 1)} testID={"theme-stop-" + i} pressed={index() === i}
          onPressedChange={() => stopIndex.set(i)} />)}
        <Button label="+" size="small" disabled={design().stops.length >= 8} onPress={() => {
          const stops = [...design().stops];
          const pos = index() + 1;
          stops.splice(pos, 0, { ...stop(), offset: Math.round((stop().offset + (stops[pos]?.offset ?? 100)) / 2) });
          patch({ stops }); stopIndex.set(pos);
        }} />
        <Button label="−" size="small" disabled={design().stops.length <= 2}
          onPress={() => patch({ stops: design().stops.filter((_, i) => i !== index()) })} />
      </View>
      <Swatches id="theme-stop-color" value={stop().color} set={color => updateStop({ color })} />
      <Measure id="theme-offset" name={t("位置", "Position")} value={stop().offset} unit="%"
        min={design().stops[index() - 1]?.offset ?? 0} max={design().stops[index() + 1]?.offset ?? 100} set={offset => updateStop({ offset })} />
      <Measure id="theme-alpha" name={t("不透明度", "Opacity")} max={100} value={Math.round(stop().opacity * 100)}
        unit="%" set={n => updateStop({ opacity: n / 100 })} />
    </View>;
  }
  function Motion() {
    return <View style={{ gap: 12 }}>
      <View style={row}>
        <Select accessibilityLabel={t("过渡", "Transition")} value={design().transition} items={items(["slide", "fade", "none"])}
          onChange={v => v && patch({ transition: v as Design["transition"] })} />
        <Select accessibilityLabel={t("缓动", "Easing")} value={design().easing} items={items(["linear", "easeIn", "easeOut", "easeInOut"])}
          onChange={v => v && patch({ easing: v as Design["easing"] })} />
      </View>
      <Measure id="theme-speed" name={t("速度", "Speed")} value={design().speed} min={.25} max={4} step={.25} unit="×"
        set={speed => patch({ speed }, "speed")} reset={() => patch({ speed: defaults().speed })} />
      <Measure id="theme-control" name={t("控件响应", "Control motion")} value={design().control ?? 280} max={2000} step={10} unit=" ms"
        set={control => patch({ control }, "control")} reset={() => patch({ control: defaults().control ?? 280 })} />
      {(["enter", "exit"] as const).map(key => <Measure id={"theme-" + key} name={key} value={design()[key]} max={2000} step={10} unit=" ms"
        set={value => patch({ [key]: value }, key)} reset={() => patch({ [key]: defaults()[key] })} />)}
      <Text style={help()}>{t("点击更新读数，查看控件响应时长和速度的组合效果。原生弹窗外框由系统控制时长，内容使用所设动效。",
        "Update the reading to preview control timing and speed. Dialog content uses these times. Its native frame uses system timing.")}</Text>
    </View>;
  }
  function Files() {
    return <View style={{ gap: 10 }}>
      <View style={row}>
        {(["patch", "full", "native"] as const).map((key, i) => <Toggle testID={"theme-output-" + key} pressed={format() === key}
          size="small" label={[t("增量", "Patch"), t("完整", "Full"), "theme.json"][i]} onPressedChange={() => format.set(key)} />)}
      </View>
      <Text style={help()}>{format() === "native"
        ? t("仅导出 NSH 色板与全局圆角。覆盖、渐变、玻璃与动效请用完整格式。", "Only the NSH palette and global radius. Use Full for overrides, gradients, glass and motion.")
        : t("配套 ProjectTheme 需要 maomi-ui 和 maomi-ui-designs。光学层可选。", "ProjectTheme uses maomi-ui and maomi-ui-designs. Optics are optional.")}</Text>
      <TextField multiline rows={6} value={output()} readOnly testID="theme-output" accessibilityLabel="JSON" />
      <View style={row}>
        <CopyButton value={output()} testID="theme-copy" />
        <Button testID="theme-export" label={t("导出到文件", "Save file")} disabled={busy()} onPress={() => void transfer(true)} />
        <Button testID="theme-open" label={t("读取文件", "Open file")} appearance="secondary" disabled={busy()} onPress={() => void transfer(false)} />
      </View>
      <TextField multiline rows={4} value={input()} testID="theme-input" onChange={value => { input.set(value); pending.set(null); }}
        placeholder={t("也可粘贴 JSON", "Or paste JSON")} accessibilityLabel={t("导入内容", "Import data")} />
      <View style={row}>
        <Button testID="theme-merge" label={t("预览合并", "Merge preview")} appearance="secondary" onPress={() => stage("merge")} />
        <Button testID="theme-replace" label={t("预览替换", "Replace preview")} appearance="secondary" onPress={() => stage("replace")} />
      </View>
      <If when={!!pending()}>
        <Text style={label()} testID="theme-conflicts">
          {t("变更 ", "Changes ") + (pending()?.changes.length ?? 0) + t("   ·   冲突 ", "   ·   Conflicts ") +
            (pending()?.changes.filter(line => line.conflict).length ?? 0)}
        </Text>
        <Button label={t("应用以上方案", "Apply changes")} testID="theme-apply" onPress={() => {
          try { pending()?.apply(); status.set(t("已导入", "Imported")); }
          catch { status.set(t("草稿已变化，请重新预览", "Draft changed. Refresh the preview.")); }
          pending.set(null);
        }} />
        {pending()?.changes.map(line => <Text style={{ ...help(), color: token(line.conflict ? "destructive" : "foreground") }}>
          {line.path + "   " + line.before + " → " + line.after}
        </Text>)}
      </If>
    </View>;
  }
  const panes = { color: Colors, shape: Shape, override: Overrides, glass: Glass, gradient: Gradient, motion: Motion, file: Files };
  function Active() {
    return () => { const Panel = panes[section()]; return <Panel />; };
  }

  // A neutral outer provider also scopes the preview in the standalone app.
  return <ThemeProvider>
    <View testID="theme-studio" style={{ gap: 12 }}>
      <View style={row}>
        <Text style={{ ...typography.heading, fontWeight: "700", color: token("foreground"), flexGrow: 1 }}>{t("主题设计器", "Theme studio")}</Text>
        {(["fluent", "macos", "material", "minimal"] as const).map((preset, i) =>
          <Button label={["Fluent", "macOS", "Material", "Minimal"][i]} testID={"theme-new-" + preset} size="small"
            appearance="secondary" onPress={() => load(preset)} />)}
      </View>
      <If when={state.ready()}>
        <View style={row}>
          <View style={{ flex: 1, minWidth: 146, maxWidth: 280 }}>
            <TextField testID="theme-name" accessibilityLabel={t("主题名称", "Theme name")} value={project().theme.name}
              onChange={name => rename(name)} maxLength={80} />
          </View>
          <Button size="small" appearance="secondary" testID="theme-duplicate" label={t("复制为副本", "Duplicate")} onPress={() => {
            const copy: Project = { ...project(), theme: { ...project().theme, name: project().theme.name.slice(0, 70) + t(" 副本", " Copy") } };
            session.commit({ baseline: project(), current: copy });
          }} />
          <Button size="small" testID="theme-undo" label={t("撤销", "Undo")} disabled={!session.canUndo()} onPress={session.undo} />
          <Button size="small" testID="theme-redo" label={t("重做", "Redo")} disabled={!session.canRedo()} onPress={session.redo} />
          <Button size="small" testID="theme-reset" label={t("恢复原始", "Restore")} appearance="secondary" onPress={() => edit(initial())} />
          <Button size="small" testID="theme-save" label={t("保存草稿", "Save draft")}
            onPress={async () => status.set(await state.flush() ? t("已保存", "Saved") : t("保存失败", "Save failed"))} />
          <Text style={help()}>{changed().length + t(" 处修改", " changes") + (state.dirty() ? " · …" : "")}</Text>
        </View>
        <If when={!!status() || !!state.error()}>
          <Text testID="theme-status" accessibilityLiveRegion="polite" style={label()}>
            {state.error() ? t("草稿存储不可用，请导出文件", "Storage unavailable. Export a file.") : status()}
          </Text>
        </If>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
          <View style={{ ...card(), width: 424, maxWidth: "100%" }}>
            <View style={row}>
              {fields().map(([key, title]) => <Toggle testID={"theme-section-" + key} label={title} pressed={section() === key}
                size="small" onPressedChange={() => { section.set(key); status.set(""); }} />)}
            </View>
            <Active />
          </View>
          <View style={{ flex: 1, minWidth: 300, gap: 12 }}>
            <View style={row}>
              {(["light", "dark", "highContrast"] as const).map((value, i) => <Toggle testID={"theme-mode-" + value}
                size="small" pressed={mode() === value} label={[t("浅色", "Light"), t("深色", "Dark"), t("高对比度", "Contrast")][i]}
                onPressedChange={() => mode.set(value)} />)}
              <Select value={background()} accessibilityLabel={t("背景", "Backdrop")} testID="theme-backdrop"
                items={["solid", "photo", "cycle"].map((value, i) => ({ value, title: [t("色板", "Palette"), t("照片", "Photo"), t("轮换", "Cycle")][i] }))}
                onChange={value => value && background.set(value as Backdrop)} />
            </View>
            <View style={row}>
              <Switch testID="theme-compare" checked={original()} onChange={original.set} label={t("原稿对照", "Compare")} />
              <Switch testID="theme-single" checked={single()} onChange={single.set} label={t("单组件", "Single")} />
              <Switch testID="theme-reduce" checked={reduced()} onChange={reduced.set}
                label={t("减少动效", "Reduced motion")} description={motionHint()} />
              <If when={!!motionHint()}>
                <Text testID="theme-motion-source" style={help()}>{motionHint()}</Text>
              </If>
            </View>
            <ThemePreview project={project()} id="draft" mode={mode()} single={single()} controls={section() === "motion"} background={background()} reduced={previewReduced()} />
            <If when={original()}>
              <Text style={label()}>{t("原始主题", "Original")}</Text>
              <ThemePreview project={initial()} id="original" mode={mode()} single={single()} controls={section() === "motion"} background={background()} reduced={previewReduced()} />
            </If>
          </View>
        </View>
      </If>
    </View>
  </ThemeProvider>;
}
