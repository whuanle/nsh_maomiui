import { batch, cleanup, Clipboard, computed, signal, Text, token, View } from "nsh";
import { Button as Swatch } from "nsh/base";
import { Button, defineStyledComponent, NumberInput, Select, Switch, TextArea, TextField, ToggleGroup,
  typography, useI18n, useLayoutWidth, type TailwindProps } from "maomi-ui";
import { ComboPlot } from "./professional";
import type { PlotInterval } from "./analysis";
import { createPlotConfig, parsePlotConfig, plotConfigCode, plotConfigProps, plotConfigTable,
  type PlotConfig, type PlotConfigSeries } from "./config";
import { paint } from "./frame";

export type PlotEditorTab = "style" | "data" | "json" | "tsx";
export interface PlotEditorProps extends TailwindProps {
  initial: PlotConfig;
  initialTab?: PlotEditorTab;
  onChange?: (config: PlotConfig) => void;
  testID?: string;
  height?: number;
}

const row = {flexDirection:"row",alignItems:"center",flexWrap:"wrap",gap:8} as const;
const panel = () => ({borderRadius:12,borderWidth:1,borderColor:token("border"),backgroundColor:token("card"),padding:16,gap:12});
const note = () => ({...typography.caption,color:token("muted-foreground")});

/** Owns a bounded edit history. A draft is only applied after the entire import passes validation. */
export const PlotEditor = defineStyledComponent<PlotEditorProps>("plot.Editor", [], props => {
  const i18n = useI18n();
  const t = (zh: string,en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const id = (key: string) => props.testID && props.testID + "-" + key;
  const layout = useLayoutWidth();
  const wide = () => layout.width() >= 780;
  const initial = props.initial;
  const history = signal<PlotConfig[]>([initial]);
  const step = signal(0);
  const config = computed(() => history()[step()]);
  const chart = computed(() => plotConfigProps(config()));
  const tab = signal<PlotEditorTab>(props.initialTab ?? "style");
  const index = signal(0);
  const current = computed(() => config().series[index()] ?? config().series[0]);
  const source = computed(() => tab() === "tsx" ? plotConfigCode(config()) : tab() === "json"
    ? JSON.stringify(config(),null,2) : tab() === "data" ? plotConfigTable(config()) : "");
  const draft = signal<string | null>(null);
  const error = signal(""), message = signal("");
  const dirty = () => draft() !== null && draft() !== source();
  const hidden = signal<string[]>([]);
  const viewport = signal<PlotInterval | null>(null);
  let revision = 0;
  cleanup(() => { revision++; });
  function clearDraft() {
    revision++; draft.set(null); error.set(""); message.set("");
  }
  function move(to: number, list = history()) {
    const next = list[to];
    if (!next) return;
    batch(() => {
      clearDraft(); hidden.set([]);
      if (!next.zoomable || next.categories !== config().categories) viewport.set(null);
      history.set(list); step.set(to);
      if (index() >= next.series.length) index.set(0);
    });
    props.onChange?.(next);
  }
  function commit(next: PlotConfig) {
    const list = history().slice(Math.max(0,step()-29),step()+1);
    list.push(next);
    move(list.length-1,list);
  }
  function update(patch: Partial<PlotConfig>) { commit({...config(),...patch}); }
  function edit(patch: Partial<PlotConfigSeries>) {
    update({series:config().series.map((s,i) => i === index() ? {...s,...patch} : s)});
  }
  function apply() {
    try {
      const value = draft() ?? source();
      commit(tab() === "json" ? parsePlotConfig(value) : createPlotConfig(value,config().title,config()));
      message.set(t("已应用到预览","Preview updated"));
    } catch (e) {
      error.set(e instanceof Error ? e.message : t("导入失败","Import failed"));
    }
  }
  async function copy() {
    const rev = ++revision;
    let status = t("请选中文字复制","Select and copy the text");
    try {
      const result = await Clipboard.writeText(draft() ?? source());
      if (result === "written") status = t("已复制","Copied");
      if (result === "requested") status = t("已请求复制","Copy requested");
    } catch { /* The text area remains selectable without clipboard permission. */ }
    if (rev === revision) message.set(status);
  }
  return <View class={props.class} classList={props.classList} testID={props.testID}
    onLayout={layout.onLayout} style={{gap:14,flexDirection:wide() ? "row" : "column",alignItems:"stretch"}}>
    <View style={{...panel(),minWidth:0,...(wide() ? {flex:1} : {})}}>
      <View style={{...row,justifyContent:"space-between"}}>
        <Text style={note()}>{t("实时预览","Live preview")} · {config().categories.length}{t(" 行"," rows")} · {config().series.length}{t(" 个系列"," series")}</Text>
        <View style={row}>
          <Button testID={id("undo")} label={t("撤销","Undo")} size="small" appearance="secondary"
            disabled={dirty() || step() === 0} onPress={() => move(step()-1)} />
          <Button testID={id("redo")} label={t("重做","Redo")} size="small" appearance="secondary"
            disabled={dirty() || step() === history().length-1} onPress={() => move(step()+1)} />
          <Button testID={id("reset")} label={t("还原","Reset")} size="small" appearance="subtle"
            disabled={dirty() || config() === initial} onPress={() => commit(initial)} />
        </View>
      </View>
      <Text testID={id("heading")} style={{...typography.subtitle,fontWeight:"600",color:token("foreground")}}>{chart().summary}</Text>
      <ComboPlot testID={id("preview")} height={props.height ?? (wide() ? 315 : 218)} summary={chart().summary}
        data={chart().data} series={chart().series} legend={chart().legend} zoomable={chart().zoomable}
        window={viewport()} onWindowChange={viewport.set}
        hidden={hidden()} onHiddenChange={hidden.set} annotations={chart().annotations} percent={chart().percent} />
    </View>
    <View style={{...panel(),...(wide() ? {width:340} : {})}}>
      <ToggleGroup value={tab()} allowDeselect={false} size="small" disabled={dirty()}
        onValueChange={v => { if (v) { clearDraft(); tab.set(v); } }} options={[
          {value:"style",label:t("样式","Style"),testID:id("style")},{value:"data",label:t("数据","Data"),testID:id("data")},
          {value:"json",label:"JSON",testID:id("json")},{value:"tsx",label:"TSX",testID:id("tsx")},
        ]} />
      <If when={tab() === "style"}>
        <TextField label={t("图表标题","Chart title")} testID={id("title")} value={config().title} onChange={title => update({title})} />
        <View style={{...row,alignItems:"flex-end"}}>
          <View style={{gap:6,flex:1,minWidth:140}}>
            <Text style={note()}>{t("编辑系列","Series")}</Text>
            <Select testID={id("series")} accessibilityLabel={t("编辑系列","Series")} value={String(index())}
              items={config().series.map((s,i) => ({value:String(i),title:s.label}))}
              onChange={v => { if (v !== null) index.set(Number(v)); }} />
          </View>
          <View style={{width:96}}>
            <TextField testID={id("unit")} label={t("单位","Unit")} value={current().unit ?? ""}
              placeholder={t("无","None")} onChange={unit => edit({unit})} />
          </View>
        </View>
        <View style={row}>
          <ToggleGroup size="small" value={current().kind} allowDeselect={false} onValueChange={kind => { if (kind) edit({kind}); }}
            options={[{value:"bar",label:t("柱形","Bar"),testID:id("bar")},{value:"line",label:t("折线","Line"),testID:id("line")},
              {value:"area",label:t("面积","Area"),testID:id("area")}]} />
          <ToggleGroup size="small" value={current().axis ?? "left"} allowDeselect={false}
            onValueChange={axis => { if (axis) edit({axis}); }}
            options={[{value:"left",label:t("左轴","Left"),testID:id("left")},{value:"right",label:t("右轴","Right"),testID:id("right")}]} />
        </View>
        <View style={row}>
          {[undefined,"#3574E6","#16A085","#F29D38","#DE5772","#9460D7","#398AA7"].map((color,i) =>
            <Swatch accessibilityLabel={color ?? t("主题色","Theme color")} testID={id("color-"+i)}
              accessibilityState={{selected:current().color === color}} onPress={() => edit({color})}
              style={{padding:3,borderWidth:2,borderRadius:15,borderColor:current().color === color ? token("foreground") : "transparent"}}>
              <View style={{width:19,height:19,borderRadius:10,backgroundColor:color ?? paint(index())}} />
            </Swatch>)}
        </View>
        <View style={row}>
          {current().kind === "line" ? <Switch label={t("虚线","Dashes")} testID={id("dashed")}
            checked={!!current().dashed} onChange={dashed => edit({dashed})} /> :
            <Switch label={t("堆叠","Stack")} testID={id("stack")} checked={!!current().stacked} onChange={stacked => edit({stacked})} />}
          <If when={config().series.some(s => s.kind !== "line" && s.stacked)}>
            <Switch label={t("百分比","Percent")} testID={id("percent")} checked={!!config().percent} onChange={percent => update({percent})} />
          </If>
        </View>
        <View style={{...row,paddingTop:12,borderTopWidth:1,borderColor:token("border")}}>
          <Switch label={t("图例","Legend")} testID={id("legend")} checked={config().legend !== false} onChange={legend => update({legend})} />
          <Switch label={t("缩放","Zoom")} testID={id("zoom")} checked={!!config().zoomable} onChange={zoomable => update({zoomable})} />
        </View>
        <NumberInput testID={id("threshold")} accessibilityLabel={t("左轴参考线","Left axis reference")}
          prefix={<Text style={note()}>{t("左轴参考线","Left reference")}</Text>} placeholder={t("无","None")}
          controlsRight value={config().threshold ?? null} onChange={v => update({threshold:v ?? undefined})} />
      </If>
      <If when={tab() !== "style"}>
        <Text style={note()}>{tab() === "data" ? t("粘贴 CSV 或表格。首行为系列名，首列为分类，空值表示缺测。","Paste CSV or TSV with headers and a category column. Blanks are gaps.")
          : tab() === "json" ? t("编辑或粘贴图表配置，应用后可撤销。","Edit or paste a configuration. Applying it is undoable.")
          : t("复制到使用 maomi-ui-plot 的 TSX 项目。","Copy into a TSX project using maomi-ui-plot.")}</Text>
        <TextArea testID={id("source")} accessibilityLabel={tab()} readOnly={tab() === "tsx"}
          rows={12} value={draft() ?? source()} onChange={v => { revision++; message.set(""); error.set(""); draft.set(v); }} />
        <View style={row}>
          <If when={tab() !== "tsx"}>
            <Button testID={id("apply")} label={t("应用","Apply")} disabled={!dirty()} onPress={apply} size="small" />
            <Button testID={id("discard")} label={t("放弃修改","Discard")} disabled={!dirty()} onPress={clearDraft} size="small" appearance="subtle" />
          </If>
          <Button testID={id("copy")} label={t("复制","Copy")} size="small" appearance="secondary" onPress={copy} />
        </View>
        <If when={!!error() || !!message()}>
          <Text testID={id("status")} style={{...note(),color:token(error() ? "destructive" : "muted-foreground")}}>{error() || message()}</Text>
        </If>
      </If>
    </View>
  </View>;
});
