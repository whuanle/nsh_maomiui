import type { ComboSeries } from "./analysis";
import type { ComboPlotProps } from "./professional";

export interface PlotConfigSeries extends Pick<ComboSeries,"label" | "kind" | "axis" | "unit" | "color" | "dashed"> {
  stacked?: boolean;
  values: readonly (number | null)[];
}
export interface PlotConfig {
  title: string;
  categories: readonly string[];
  series: readonly PlotConfigSeries[];
  legend?: boolean;
  zoomable?: boolean;
  percent?: boolean;
  threshold?: number;
}

/** Only data and display options cross the JSON boundary. Never accept callbacks or arbitrary chart props. */
function validate(config: PlotConfig): PlotConfig {
  if (!config || typeof config.title !== "string") throw new Error("缺少标题 / Missing title");
  if (!Array.isArray(config.categories) || !config.categories.length || config.categories.length > 5000 ||
      config.categories.some(c => typeof c !== "string" || !c.trim()))
    throw new Error("需要 1–5000 个非空分类 / Expected 1–5000 non-empty categories");
  if (!Array.isArray(config.series) || !config.series.length || config.series.length > 12)
    throw new Error("需要 1–12 个系列 / Expected 1–12 series");
  function flag(v?: boolean) {
    if (v !== undefined && typeof v !== "boolean") throw new Error("开关需为布尔值 / Expected a boolean");
    return v;
  }
  if (config.threshold !== undefined && !Number.isFinite(config.threshold))
    throw new Error("参考值应为数字 / Invalid threshold");
  const seen = new Set<string>();
  const series = config.series.map((s: PlotConfigSeries,i) => {
    const error = new Error("请检查系列 / Invalid series " + (i+1));
    if (!s || typeof s.label !== "string" || !s.label.trim() || seen.has(s.label.trim()))
      throw new Error("系列名不能为空或重复 / Missing or duplicate series name " + (i+1));
    seen.add(s.label.trim());
    if (!["bar","line","area"].includes(s.kind) || (s.axis !== undefined && !["left","right"].includes(s.axis)) ||
        (s.color !== undefined && (typeof s.color !== "string" || !/^#[0-9a-f]{6}$/i.test(s.color))) ||
        (s.unit !== undefined && typeof s.unit !== "string")) throw error;
    if (!Array.isArray(s.values) || s.values.length !== config.categories.length ||
        s.values.some(n => n !== null && !Number.isFinite(n))) throw error;
    return {label:s.label,kind:s.kind,axis:s.axis,color:s.color,unit:s.unit,dashed:flag(s.dashed),
      stacked:flag(s.stacked),values:s.values};
  });
  return {title:config.title,categories:config.categories,series,legend:flag(config.legend),
    zoomable:flag(config.zoomable),percent:flag(config.percent),threshold:config.threshold};
}

export function parsePlotConfig(json: string): PlotConfig {
  let value: PlotConfig;
  try { value = JSON.parse(json); }
  catch { throw new Error("JSON 格式有误 / Invalid JSON"); }
  return validate(value);
}

// Comma or tab separated input. Quoted cells may contain delimiters, doubled quotes and line breaks.
function table(source: string) {
  const text = source.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false, closed = false, delimiter = "";
  const invalid = () => new Error("引号不匹配 / Invalid quotes · " + (rows.length+1));
  for (let i=0; i<=text.length; i++) {
    const c = text[i] ?? "\n";
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i+1] === '"') { cell += '"'; i++; }
      else { quoted = false; closed = true; }
      continue;
    }
    if (!delimiter && (c === "," || c === "\t")) delimiter = c;
    if (c === delimiter || c === "\n") {
      row.push(cell.trim()); cell = ""; closed = false;
      if (c === "\n") {
        if (row.length > 1 || row[0]) rows.push(row);
        row = [];
      }
    } else if (c === '"') {
      if (cell.trim() || closed) throw invalid();
      quoted = true; cell = "";
    } else {
      if (closed && c.trim()) throw invalid();
      cell += c;
    }
  }
  if (quoted) throw invalid();
  return rows;
}

/** Preserve style by column name when editing or reordering data. An empty reading is a gap. */
export function createPlotConfig(source: string, title: string, previous?: PlotConfig): PlotConfig {
  const [head,...rows] = table(source);
  if (!head || head.length < 2 || !rows.length) throw new Error("需要表头和数据行 / Expected header and data");
  rows.forEach((row,i) => {
    if (row.length !== head.length) throw new Error("列数不匹配 / Wrong column count · " + (i+2));
  });
  const series = head.slice(1).map((label,j) => {
    const style = previous?.series.find(s => s.label === label);
    const kind: PlotConfigSeries["kind"] = j === 0 ? "bar" : "line";
    return {kind,...style,label,values:rows.map((row,i) => {
      const cell = row[j+1];
      if (!cell) return null;
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(cell) || !Number.isFinite(Number(cell)))
        throw new Error("数值有误 / Invalid number · " + (i+2) + " · " + label);
      return Number(cell);
    })};
  });
  return validate({legend:true,...previous,title,categories:rows.map(r => r[0]),series});
}

export function plotConfigTable(config: PlotConfig) {
  const quote = (s: string) => /[",\t\r\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s;
  return [["X",...config.series.map(s => quote(s.label))].join(","),
    ...config.categories.map((c,i) => [quote(c),...config.series.map(s => s.values[i])].join(","))].join("\n");
}

export function plotConfigProps(config: PlotConfig): ComboPlotProps {
  const series = config.series.map(({label,kind,axis,unit,color,stacked,dashed},i) => ({
    key:"s"+i, label, kind, axis, unit, color, stack:stacked && kind !== "line" ? "total" : undefined,
    dashed:kind === "line" ? dashed : undefined,
  }));
  return {summary:config.title || "Chart",series,legend:config.legend !== false,zoomable:config.zoomable,percent:config.percent,
    annotations:config.threshold === undefined ? undefined : [{value:config.threshold,label:String(config.threshold)}],
    data:config.categories.map((label,i) => {
      const values: Record<string,number|null> = {};
      config.series.forEach((s,j) => { values[series[j].key] = s.values[i]; });
      return {key:"x"+i,label,values};
    })};
}

export function plotConfigCode(config: PlotConfig) {
  const json = JSON.stringify(plotConfigProps(config),null,2).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
  return 'import { ComboPlot, type ComboPlotProps } from "maomi-ui-plot";\n\nconst chart: ComboPlotProps = ' +
    json + ';\n\nexport function MyChart() {\n  return <ComboPlot {...chart} />;\n}\n';
}
