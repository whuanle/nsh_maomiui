import * as css from "./theme-studio.css.ts";
import { computed, reduceMotion, Scroll, signal, Text, token, View, type ScrollRef } from "nsh";
import { availableHeight, availableWidth, Button, resolveStyle, Select, Switch, TextField, ThemeProvider, Toggle, useI18n, useLayoutWidth, useTheme,
  type ThemeAppearance, type ThemePreset } from "maomi-ui";
import { CopyButton } from "maomi-ui-designs";
import { canMountShader } from "maomi-ui-shader";
import { differences, exportProject, gradient, newProject, type Design,
  type Project, type Stop } from "../../cases/theme-project";
import { dialogs, readTheme, useThemeSession, writeTheme, type LiveTheme, type ThemeFiles } from "./theme-session";
import { ThemePreview, type Backdrop } from "./theme-preview";
import { PaletteEditor } from "./theme-colors";
import { help, label, Measure, row, Swatches } from "./theme-inputs";
import { MissingStyle, StyleEditor } from "./theme-styles";
import { ComponentEditor } from "./theme-components";

const items = (names: readonly string[]) => names.map(value => ({ value, title: value }));
const card = () => css.card();

export function ThemeStudio(props: {
  files?: ThemeFiles;
  live?: LiveTheme;
  onClose?: () => void;
  onMenuChange?: (open: boolean) => void;
} = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const host = useTheme();
  const layout = useLayoutWidth();
  const settingsWidth = () => layout.width() < 630 ? "100%" : Math.min(424, (layout.width() - css.actions.gap) / 2);
  const live = props.live;
  const compact = () => !!live && (availableWidth() < 466 || availableHeight() < 500);
  const session = live?.session ?? useThemeSession();
  const { state, edit, project } = session;
  const initial = () => state.value().baseline;
  const design = () => project().design;
  const defaults = () => initial().design;
  const { section, stopIndex } = session.selection;
  const localMode = signal<ThemeAppearance>("light");
  const mode = () => live ? host.appearance : localMode();
  const setMode = live?.setAppearance ?? localMode.set;
  const localReduced = signal(false);
  const reduced = live?.reduced ?? localReduced;
  const setReduced = live?.setReduced ?? localReduced.set;
  const previewReduced = () => host.motion === "reduced" || reduced();
  const motionHint = () => reduceMotion() ? t("系统已开启", "On in system settings")
    : !live && host.motion === "reduced" ? t("应用已开启", "On in app settings") : undefined;
  const original = signal(false);
  const single = signal(false);
  const background = signal<Backdrop>("solid");
  const index = () => Math.min(stopIndex(), design().stops.length - 1);
  const stop = () => design().stops[index()];
  const { status, busy, input, format, pending } = session.files;
  let controls: ScrollRef | undefined;
  const changed = computed(() => differences({ baseline: initial(), current: initial() }, project()));
  const output = computed(() => exportProject(state.value(), format()));
  const fields = () => ([
    ["style", t("风格", "Style")], ["color", t("颜色", "Colors")], ["shape", t("排版", "Layout")], ["override", t("组件", "Components")],
    ["glass", t("玻璃", "Glass")], ["gradient", t("渐变", "Gradient")], ["motion", t("动效", "Motion")], ["file", t("文件", "Files")],
  ] as const);
  function patch(part: Partial<Design>, field?: string) {
    edit({ ...project(), design: { ...design(), ...part } }, field);
  }
  function updateStop(value: Partial<Stop>) {
    patch({ stops: design().stops.map((entry, i) => i === index() ? { ...entry, ...value } : entry) },
      "stop-" + index() + Object.keys(value)[0]);
  }
  function rename(name: string, source = project()) {
    if (name.trim()) edit({ ...source, theme: { ...source.theme, name: name.slice(0, 80) } }, "name");
  }
  function load(preset?: ThemePreset) {
    const project = newProject(preset);
    session.commit({ baseline: project, current: project });
    status.set("");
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
  function Styles() {
    return <StyleEditor session={session} live={!!live} reduced={previewReduced()} mode={mode()} onMenuChange={props.onMenuChange} />;
  }
  function Colors() {
    return <PaletteEditor session={session} mode={mode()} setMode={setMode} onMenuChange={props.onMenuChange} />;
  }
  function Shape() {
    return <View style={css.options}>
      <View style={row}>
        <Select<Design["density"]> testID="theme-density" onOpenChange={props.onMenuChange} value={design().density} accessibilityLabel={t("密度", "Density")}
          items={[{ value: "compact", title: t("紧凑", "Compact") }, { value: "standard", title: t("标准", "Standard") },
            { value: "comfortable", title: t("宽松", "Comfortable") }]}
          onChange={v => v && session.setDensity(v)} />
        <Select onOpenChange={props.onMenuChange} value={design().weight} items={items(["400", "500", "600", "700"])} accessibilityLabel={t("字重", "Weight")}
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
    return <ComponentEditor session={session} live={!!live} mode={mode()} onMenuChange={props.onMenuChange} />;
  }
  function Glass() {
    return <View style={css.gradientControls}>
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
    return <View style={css.options}>
      <View style={{ ...css.gradientPreview(), backgroundImage: gradient(design()) }} />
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
    return <View style={css.controls}>
      <View style={row}>
        <Select onOpenChange={props.onMenuChange} accessibilityLabel={t("过渡", "Transition")} value={design().transition} items={items(["slide", "fade", "none"])}
          onChange={v => v && patch({ transition: v as Design["transition"] })} />
        <Select onOpenChange={props.onMenuChange} accessibilityLabel={t("缓动", "Easing")} value={design().easing} items={items(["linear", "easeIn", "easeOut", "easeInOut"])}
          onChange={v => v && patch({ easing: v as Design["easing"] })} />
      </View>
      <Measure id="theme-speed" name={t("速度", "Speed")} value={design().speed} min={.25} max={4} step={.25} unit="×"
        set={speed => patch({ speed }, "speed")} reset={() => patch({ speed: defaults().speed })} />
      <Measure id="theme-control" name={t("控件响应", "Control motion")} value={design().control ?? 280} max={2000} step={10} unit=" ms"
        set={control => patch({ control }, "control")} reset={() => patch({ control: defaults().control ?? 280 })} />
      {(["enter", "exit"] as const).map(key => <Measure id={"theme-" + key} name={key} value={design()[key]} max={2000} step={10} unit=" ms"
        set={value => patch({ [key]: value }, key)} reset={() => patch({ [key]: defaults()[key] })} />)}
      <If when={!!live}><Reduced /></If>
      <If when={!live}><Text style={help()}>{t("点击更新读数，查看控件响应时长和速度的组合效果。原生弹窗外框由系统控制时长，内容使用所设动效。",
        "Update the reading to preview control timing and speed. Dialog content uses these times. Its native frame uses system timing.")}</Text></If>
    </View>;
  }
  function Files() {
    return <View style={css.options}>
      <If when={!!live}><View style={row}><ProjectName /><Save /></View></If>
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
      <TextField multiline rows={4} value={input()} testID="theme-input" autoCorrect={false} autoCapitalize="none"
        onChange={value => { input.set(value); pending.set(null); }}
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
  const panes = { style: Styles, color: Colors, shape: Shape, override: Overrides, glass: Glass, gradient: Gradient, motion: Motion, file: Files };
  function Active() {
    return () => { const Panel = panes[section()]; return <Panel />; };
  }

  function ProjectName() {
    return <>
      <View style={css.toolbarField}>
        <TextField testID="theme-name" accessibilityLabel={t("主题名称", "Theme name")} value={project().theme.name}
          onChange={name => rename(name)} maxLength={80} />
      </View>
      <Button size="small" appearance="secondary" testID="theme-duplicate" label={t("复制为副本", "Duplicate")} onPress={() => {
        const copy: Project = { ...project(), theme: { ...project().theme, name: project().theme.name.slice(0, 70) + t(" 副本", " Copy") } };
        session.commit({ baseline: project(), current: copy });
      }} />
    </>;
  }
  function Save() {
    return <Button size="small" testID="theme-save" label={t("保存草稿", "Save draft")}
      onPress={async () => status.set(await state.flush() ? t("已保存", "Saved") : t("保存失败", "Save failed"))} />;
  }
  function History() {
    return <>
      <Button size="small" testID="theme-undo" accessibilityLabel={t("撤销", "Undo")} label={compact() ? "↶" : t("撤销", "Undo")} disabled={!session.canUndo()} onPress={session.undo}
        appearance={live ? "subtle" : "primary"} />
      <Button size="small" testID="theme-redo" accessibilityLabel={t("重做", "Redo")} label={compact() ? "↷" : t("重做", "Redo")} disabled={!session.canRedo()} onPress={session.redo}
        appearance={live ? "subtle" : "primary"} />
      <Button size="small" testID="theme-reset" label={compact() ? t("恢复", "Reset") : t("恢复原始", "Restore")} appearance="secondary" onPress={() => edit(initial())} />
    </>;
  }
  function Changes() {
    return <Text style={help()}>{changed().length + t(" 处修改", changed().length === 1 ? " change" : " changes") + (state.dirty() ? " · …" : "")}</Text>;
  }
  function Status() {
    return <If when={!!status() || !!state.error()}>
      <Text testID="theme-status" accessibilityLiveRegion="polite" style={label()}>
        {state.error() ? t("草稿存储不可用，请导出文件", "Storage unavailable. Export a file.") : status()}
      </Text>
    </If>;
  }
  const editorPresets = ["fluent", "macos", "material"] as const;
  const presets = [...editorPresets, "minimal"] as const;
  const presetNames = ["Fluent", "macOS", "Material", "Minimal"];
  const projectTitle = () => {
    const name = project().theme.name;
    const index = presets.findIndex(preset => preset === name);
    return index < 0 ? name : presetNames[index];
  };
  function Presets() {
    return <>
      <Text style={help()}>{t("新建", "New")}</Text>
      <If when={!!live}>
        <Button label={t("默认", "Default")} testID="theme-new-default" class="flex-1! px-1!" size="small" appearance="secondary" onPress={() => load()} />
      </If>
      {presets.map((preset, i) =>
        <Button label={presetNames[i]} class={live ? "flex-1! px-1!" : undefined} testID={"theme-new-" + preset} size="small"
          appearance="secondary" selected={!!live && initial().theme.name === preset} onPress={() => load(preset)} />)}
    </>;
  }
  function Sections() {
    return <View style={live ? css.panelTabs() : css.sections}>
      {fields().map(([key, title]) => <Toggle testID={"theme-section-" + key} label={title} pressed={section() === key}
        size="small" variant={live ? "filled" : "solid"} class={live ? compact() ? "px-1!" : "px-[7px]!" : undefined}
        onPressedChange={() => {
          section.set(key);
          status.set("");
          controls?.scrollTo({ y: 0, animated: false });
        }} />)}
    </View>;
  }
  function Modes() {
    return <>{(["light", "dark", "highContrast"] as const).map((value, i) => <Toggle testID={"theme-mode-" + value}
      size="small" pressed={mode() === value} label={[t("浅色", "Light"), t("深色", "Dark"), t("高对比度", "Contrast")][i]}
      onPressedChange={() => setMode(value)} />)}</>;
  }
  function Reduced() {
    return <>
      <Switch testID="theme-reduce" checked={reduced()} onChange={setReduced}
        label={t("减少动效", "Reduced motion")} description={motionHint()} />
      <If when={!!motionHint()}>
        <Text testID="theme-motion-source" style={help()}>{motionHint()}</Text>
      </If>
    </>;
  }

  // Use the platform style, isolated from project overrides that might hide the editor.
  const editorRadius = { fluent: 4, macos: 8, material: 14 };
  const editorStyle = computed(() => live && editorPresets.find(id => host.hasKit(id)));
  const editorKits = computed(() => {
    const id = editorStyle();
    return id ? resolveStyle({ id, version: 1 },
      { appearance: host.appearance, density: id === "material" ? "compact" : "standard", radius: editorRadius[id] }) : [];
  });
  if (live) return <ThemeProvider inheritKits={false} kits={editorKits()}>
    <View testID="theme-studio" style={{ ...css.panel, width: Math.min(i18n.locale().startsWith("zh") ? 444 : 474, availableWidth(10)), maxHeight: availableHeight() - 60 }}>
      <View style={css.panelHeader}>
        <View style={css.fill}>
          {compact() ? (
            <Select<ThemePreset | "default"> testID="theme-presets" size="small" value={null} triggerClass="w-full min-w-0!"
              placeholder={t("新建主题", "New theme")} accessibilityLabel={t("用预设新建主题", "New theme from preset")}
              items={[{ value: "default", title: t("默认", "Default") }, ...presets.map((value, i) => ({ value, title: presetNames[i] }))]}
              onOpenChange={props.onMenuChange} onChange={v => v && load(v === "default" ? undefined : v)} />
          ) : (
            <>
              <Text testID="theme-current" role="header" style={{ ...css.panelTitle(), numberOfLines: 1 }}>{projectTitle()}</Text>
              <Changes />
            </>
          )}
        </View>
        <History />
        <Button label="×" size="small" testID="theme-close" accessibilityLabel={t("关闭主题设计器", "Close theme studio")}
          appearance="subtle" onPress={props.onClose} />
      </View>
      <If when={state.ready()}>
        <If when={!compact() && section() !== "style"}><View style={css.sections}><Presets /></View></If>
        <Sections />
        <Scroll testID="theme-controls" ref={node => { controls = node; }} style={{ flexShrink: 1 }} contentStyle={css.panelBody}>
          <Status />
          <MissingStyle session={session} />
          <Active />
        </Scroll>
      </If>
    </View>
  </ThemeProvider>;

  // A neutral outer provider also scopes the preview in the standalone app.
  return <ThemeProvider>
    <View testID="theme-studio" style={css.controls} onLayout={layout.onLayout}>
      <View style={row}>
        <View style={css.heading}>
          <Text role="header" style={css.title()}>{t("主题设计器", "Theme studio")}</Text>
        </View>
        <Presets />
      </View>
      <If when={state.ready()}>
        <View style={row}>
          <ProjectName />
          <History />
          <Save />
          <Changes />
        </View>
        <Status />
        <MissingStyle session={session} />
        <View style={css.actions}>
          <View style={{ ...card(), width: settingsWidth() }}>
            <Sections />
            <Active />
          </View>
          <View style={css.content}>
            <View style={row}>
              <If when={section() !== "color"}><Modes /></If>
              <Select value={background()} accessibilityLabel={t("背景", "Backdrop")} testID="theme-backdrop"
                items={["solid", "photo", "cycle"].map((value, i) => ({ value, title: [t("色板", "Palette"), t("照片", "Photo"), t("轮换", "Cycle")][i] }))}
                onChange={value => value && background.set(value as Backdrop)} />
            </View>
            <View style={row}>
              <Switch testID="theme-compare" checked={original()} onChange={original.set} label={t("原稿对照", "Compare")} />
              <Switch testID="theme-single" checked={single()} onChange={single.set} label={t("单组件", "Single")} />
              <Reduced />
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
