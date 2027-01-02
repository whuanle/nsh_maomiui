import { expect, open, test } from "nsh/test";
import { findComponents, galleryMenu, galleryPath, plotPages, showcaseIndex } from "../src/workbench/pages/showcaseCatalog";
import { galleryDocUrl } from "../src/workbench/pages/galleryDocs";

test("plot names and Chinese labels resolve to unique pages without counting the dashboards twice", () => {
  const indexed = showcaseIndex.filter(item => galleryPath(item.group) === "maomi-ui-plot");
  expect(indexed.length).toBe(52);
  expect(plotPages.length).toBe(indexed.length);
  for (const [name, label, category] of plotPages) {
    expect(findComponents(name)[0]?.group.id).toBe(name);
    expect(findComponents(label)[0]?.group.id).toBe(name);
    expect(indexed.filter(item => item.name === name).map(item => item.group.category)).toEqual([category]);
    for (const locale of ["zh", "en"]) {
      expect(galleryDocUrl(name, name, locale)).toBe("https://docs.whuanle.cn/" + locale + "/nsh__maomiui/Plot");
    }
  }
  expect(galleryMenu.find(c => c.id === "charts")?.groups.map(g => g.id).sort())
    .toEqual(["explorer", "marks", "plot", "plotStudio"]);
  expect(findComponents("Grid")[0]?.name).toBe("Grid");
  expect(findComponents("K线图")[0]?.name).toBe("CandlestickPlot");
});

async function charts(platform?: "windows") {
  const app = await open("../Gallery.tsx", { width: 1200, height: 850, platform });
  await app.press("id:gallery-package");
  await app.press("role:option[maomi-ui-plot]");
  await app.waitFor("id:demo-TrendPlot");
  return app;
}

test("the plot package shows the chart grid alias and the four original examples", async () => {
  const app = await charts();
  for (const [name] of plotPages) expect(app.count("id:gallery-nav-" + name)).toBe(1);
  await app.type("id:playground-search", "Grid");
  expect(app.count("id:playground-match-Grid")).toBe(0);
  await app.press("id:playground-match-PlotGrid");
  await app.press("id:grid-density");
  await app.press("id:gallery-code-PlotGrid");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toContain("Grid as PlotGrid");
  expect(app.value("id:gallery-source")).toContain("<PlotGrid ");
  await app.press("id:gallery-code-PlotGrid");
  expect(app.texts("id:grid-interval").join("")).toContain("10 ms");
  for (const [group, target] of [
    ["plot", "plot-example"], ["marks", "plot-marks"], ["explorer", "plot-explorer"], ["plotStudio", "plot-studio"],
  ]) {
    await app.press("id:gallery-nav-" + group);
    await app.waitFor("id:" + target);
    expect(app.count("role:button[查看代码]")).toBeGreaterThan(0);
  }
});

test("the appearance scope has a standalone source and keeps its state when the reader opens", async () => {
  const app = await charts();
  await app.type("id:playground-search", "入场动效");
  await app.keyboard.press("Enter");
  await app.waitFor("id:scope-bars");
  await app.press("id:scope-visible");
  expect(app.count("id:scope-bars")).toBe(0);
  expect(app.enabled("id:scope-replay")).toBe(false);
  await app.press("id:scope-visible");
  await app.press("id:scope-replay");
  await app.press("id:gallery-code-PlotAppearScope");
  await app.waitFor("id:gallery-source");
  const code = app.value("id:gallery-source")!;
  expect(code).toContain("<PlotAppearScope ");
  expect(code).toContain("appearGeneration={generation()}");
  expect(code.includes("PlotMarks")).toBe(false);
  await app.press("id:gallery-code-PlotAppearScope");
  expect(app.texts("id:scope-generation").join("")).toContain("2");
});

test("chart readouts follow the theme and opening code preserves the narrow view", async () => {
  const app = await charts();
  await app.press("id:gallery-nav-PlotGrid");
  const ink = () => app.spanStyle("id:grid-interval >> text:刻度间隔").color;
  const light = ink();
  await app.press("id:playground-appearance");
  await app.press("深色");
  expect(ink() === light).toBe(false);
  expect(ink()).toBe(app.spanStyle("id:gallery-heading >> text:PlotGrid").color);
  await app.setViewport(560, 760);
  await app.press("id:grid-density");
  await app.press("id:gallery-code-PlotGrid");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toContain("css.readout()");
  expect(app.texts("id:grid-interval").join("")).toContain("10 ms");
});

test("brush, time window and flow controls update the standalone examples", async () => {
  const app = await charts();
  await app.type("id:playground-search", "组合图");
  await app.press("id:playground-match-ComboPlot");
  await app.waitFor("id:combo-orders-chart");
  expect(app.count("id:plot-explorer")).toBe(0);
  await app.drag("id:combo-orders-chart", { x: 150 });
  await app.waitUntil(() => app.enabled("id:combo-clear"));
  expect(app.texts("id:combo-orders").join("").includes("504")).toBe(false);
  await app.press("id:combo-clear");
  expect(app.texts("id:combo-orders").join("")).toContain("504");
  await app.press("id:gallery-nav-PlotNavigator");
  await app.press("id:nav-spike");
  expect(app.texts("id:nav-window").join("")).toBe("10s – 25s");
  await app.press("id:nav-latest");
  expect(app.texts("id:nav-window").join("")).toBe("45s – 60s");
  await app.press("id:gallery-nav-Sankey");
  await app.press("id:flow-divert");
  expect(app.texts("id:flow-total").join("")).toBe("铁路 80 · 公路 40");
});

test("chart legends coordinate views and normalize percentages over visible channels only", async () => {
  const app = await charts("windows");
  await app.press("id:gallery-nav-PlotLegend");
  await app.hover("id:traffic-now");
  await app.waitFor("id:traffic-now-tooltip");
  expect(app.texts("id:traffic-now-tooltip").join("")).toContain("网页");
  await app.press("id:traffic-legend-web");
  expect(app.enabled("id:traffic-legend-app")).toBe(false);
  for (const chart of ["traffic-now","traffic-before"]) {
    await app.hover("id:" + chart);
    const readout = app.texts("id:" + chart + "-readout").join("");
    expect(readout).toContain("客户端");
    expect(readout.includes("网页")).toBe(false);
  }
  await app.press("id:gallery-nav-ComboPlot");
  await app.press("id:channel-percent-legend-online");
  expect(app.texts("id:channel-percent-readout").join("")).toContain("100%");
  await app.press("id:channel-percent-legend-online");
  expect(app.texts("id:channel-percent-readout").join("")).toContain("41.509%");
  await app.press("id:flow-history-in");
  expect(app.enabled("id:flow-history-left")).toBe(true);
  await app.press("id:flow-history-right");
  await app.press("id:flow-history-reset");
  expect(app.enabled("id:flow-history-left")).toBe(false);
  await app.press("id:gallery-code-ComboZoom");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toContain("onExportImage={preview}");
  expect(app.value("id:gallery-source")!.includes("combo-stack")).toBe(false);
});

test("distribution and comparison pages recompute actual values when the inputs change", async () => {
  const app = await charts();
  await app.press("id:gallery-nav-HistogramPlot");
  await app.press("id:delivery-hist");
  await app.keyboard.press("End");
  expect(app.texts("id:delivery-hist-readout").join("")).toContain("[50, 60] · 2");
  await app.press("id:bins-fine");
  await app.press("id:delivery-hist");
  await app.keyboard.press("End");
  expect(app.texts("id:delivery-hist-readout").join("")).toContain("[55, 60] · 1");
  await app.press("id:gallery-nav-WaterfallPlot");
  expect(app.texts("id:stock-changes-readout").join("")).toContain("期末 · 53");
  await app.press("id:stock-returns");
  expect(app.texts("id:stock-changes-readout").join("")).toContain("期末 · 41");
  await app.press("id:gallery-nav-FunnelPlot");
  expect(app.texts("id:conversion-readout").join("")).toContain("85%");
  await app.press("id:funnel-previous");
  expect(app.texts("id:conversion-readout").join("")).toContain("23.1%");
  await app.press("id:gallery-nav-BulletPlot");
  await app.press("id:bullet-strict");
  expect(app.texts("id:shop-targets-readout").join("")).toContain("目标 95%");
});

test("hierarchies drill down and back, tree branches fold and graph examples remain keyboard accessible", async () => {
  const app = await charts();
  for (const name of ["SunburstPlot","CirclePackingPlot"]) {
    await app.press("id:gallery-nav-" + name);
    await app.press("id:budget-rd");
    expect(app.texts("id:budget-current").join("")).toBe("研发");
    await app.press("id:budget-all");
    expect(app.enabled("id:budget-all")).toBe(false);
  }
  for (const name of ["MindMapPlot","DendrogramPlot","FishbonePlot","OrganizationPlot","IndentedTreePlot"]) {
    await app.press("id:gallery-nav-" + name);
    await app.press("id:tree-collapse");
    expect(app.texts("id:tree-state").join("")).toContain("3");
    await app.press("id:tree-restore");
    expect(app.enabled("id:tree-restore")).toBe(false);
  }
  await app.press("id:gallery-nav-FlowDirectionPlot");
  await app.press("id:flow-down");
  await app.press("id:process-graph");
  await app.keyboard.press("Home");
  expect(app.texts("id:process-graph-readout").join("")).toContain("搜索 680");
  await app.press("id:gallery-nav-DotMap");
  await app.press("id:site-zoom");
  await app.press("id:sites-map");
  await app.keyboard.press("Home");
  expect(app.texts("id:sites-map-readout").join("")).toContain("北仓 · 45");
});

test("bilingual example search isolates the selected code and restores the complete page", async () => {
  const app = await charts();
  await app.type("id:playground-search", "三集合");
  await app.press("id:gallery-demo-VennThree");
  await app.waitFor("id:VennThree");
  expect(app.count("role:button[查看代码]")).toBe(1);
  expect(app.count("id:audience-venn")).toBe(0);
  expect(app.texts("id:triple-union").join("")).toContain("178");
  await app.press("id:triple-change");
  expect(app.texts("id:triple-union").join("")).toContain("184");
  await app.press("id:gallery-code-VennThree");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toContain("withFirst:24");
  expect(app.value("id:gallery-source")!.includes("audience-venn")).toBe(false);
  await app.press("id:plot-demo-all");
  expect(app.count("role:button[查看代码]")).toBe(4);
  expect(app.count("id:gallery-source")).toBe(0);
  await app.type("id:playground-search", "cluster sites");
  await app.keyboard.press("Enter");
  await app.waitFor("id:MapCluster");
  await app.press("id:MapCluster");
  await app.keyboard.press("Home");
  await app.keyboard.press("Enter");
  await app.waitFor("站点明细");
  await app.press("id:cluster-home");
  expect(app.enabled("id:cluster-home")).toBe(false);
});

test("selection zoom drives both windows, annotations and a dense line retain raw readings", async () => {
  const app = await charts();
  await app.press("id:gallery-nav-ComboPlot");
  await app.press("id:ComboBrushZoom-selection");
  expect(app.texts("id:shared-window").join("")).toContain("08:00 – 12:00");
  expect(app.enabled("id:ComboBrushZoom-selection")).toBe(false);
  await app.press("id:linked-sales");
  await app.keyboard.press("End");
  expect(app.texts("id:linked-sales-readout").join("")).toContain("12:00");
  await app.press("id:ComboBrushZoom-reset");
  expect(app.texts("id:shared-window").join("")).toContain("全天");
  expect(app.texts("id:ComboThreshold-readout").join("")).toContain("峰值 166");
  await app.press("id:threshold-mode");
  expect(app.texts("id:ComboThreshold-readout").join("").includes("峰值 166")).toBe(false);
  await app.press("id:dense-count");
  expect(app.texts("id:ComboDense-readout").join("")).toContain("96 kPa");
  await app.press("id:ComboDense");
  await app.keyboard.press("End");
  expect(app.texts("id:ComboDense-readout").join("")).toContain("9999");
  await app.keyboard.press("ArrowLeft");
  expect(app.texts("id:ComboDense-readout").join("")).toContain("9998");
});

test("the editor previews styles, rejects broken imports and exports the current chart independently of the Gallery source", async () => {
  const app = await charts();
  await app.press("id:gallery-nav-PlotEditor");
  await app.press("id:order-editor-area");
  expect(app.texts("id:editor-result").join("")).toContain("area / bar / line");
  await app.press("id:order-editor-undo");
  expect(app.texts("id:editor-result").join("")).toContain("bar / bar / line");
  await app.press("id:order-editor-redo");
  await app.press("id:order-editor-color-2");
  await app.type("id:order-editor-unit","kg");
  await app.press("id:order-editor-zoom");
  await app.press("id:order-editor-preview-in");
  expect(app.enabled("id:order-editor-preview-reset")).toBe(true);
  await app.press("id:order-editor-json");
  const original = app.value("id:order-editor-source")!;
  expect(original).toContain("#16A085");
  expect(original).toContain('"unit": "kg"');
  await app.clear("id:order-editor-source");
  await app.type("id:order-editor-source", "{}");
  await app.press("id:order-editor-apply");
  expect(app.texts("id:order-editor-status").join("")).toContain("Missing title");
  expect(app.enabled("id:order-editor-tsx")).toBe(false);
  await app.press("id:order-editor-discard");
  expect(app.value("id:order-editor-source")).toBe(original);
  await app.press("id:order-editor-data");
  await app.clear("id:order-editor-source");
  await app.type("id:order-editor-source","X,A,B\none,4,5\ntwo,,7");
  await app.press("id:order-editor-apply");
  expect(app.enabled("id:order-editor-preview-reset")).toBe(false);
  await app.press("id:order-editor-tsx");
  expect(app.value("id:order-editor-source")).toContain("export function MyChart");
  expect(app.value("id:order-editor-source")).toContain('"s0": null');
  await app.press("id:gallery-code-PlotEditor");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toContain("<PlotEditor ");
  expect(app.value("id:gallery-source")!.includes("csv-editor")).toBe(false);
  await app.press("id:gallery-code-PlotEditor");
  await app.press("id:order-editor-undo");
  expect(app.value("id:order-editor-source")).toContain('"kind": "area"');
  await app.press("id:order-editor-reset");
  expect(app.value("id:order-editor-source")!.includes('"kind": "area"')).toBe(false);
});

test("a million samples support raw keyboard navigation, cursor linking, peak zoom and gap recovery", async () => {
  const app = await charts();
  await app.press("id:gallery-nav-TimeSeriesPlot");
  expect(app.texts("id:million-stats").join("")).toContain("25,000");
  await app.press("id:million-peak");
  expect(app.texts("id:million-stats").join("")).toContain("734121 – 734521");
  await app.press("id:million");
  await app.keyboard.press("End");
  await app.keyboard.press("ArrowLeft");
  expect(app.texts("id:million-readout").join("")).toContain("734520");
  await app.press("id:million-reset");
  expect(app.texts("id:million-stats").join("")).toContain("1,000,000");
  await app.drag("id:million",{x:-105});
  await app.wait(100);
  expect(app.enabled("id:million-selection")).toBe(true);
  await app.press("id:million-selection");
  expect(app.texts("id:million-stats").join("").includes("1,000,000")).toBe(false);
  await app.press("id:pressure-trace-in");
  expect(app.texts("id:flow-trace-stats").join("")).toContain("2,048");
  await app.press("id:pressure-trace");
  await app.keyboard.press("Home");
  expect(app.texts("id:flow-trace-readout").join("")).toContain("3072");
  expect(app.texts("id:time-gaps-stats").join("")).toContain("缺测 30");
  await app.press("id:time-offline");
  expect(app.texts("id:time-gaps-stats").join("").includes("缺测")).toBe(false);
});

test("the layered network traces across levels and keeps cycles in the standalone code", async () => {
  const app = await charts();
  await app.press("id:gallery-nav-NetworkPlot");
  expect(app.texts("id:trace-keys").join("")).toContain("A / C / B");
  await app.press("id:trace-direction");
  expect(app.texts("id:trace-keys").join("")).toContain("F / H");
  await app.press("id:gallery-code-NetworkLayered");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toContain("layeredLayout");
  expect(app.value("id:gallery-source")).toContain('["hold","hold"]');
});
