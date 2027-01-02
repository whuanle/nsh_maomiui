# Maomi Plot 选图与交互指南

在 [Maomi UI Gallery](gallery.md#逐个查看图表组件) 的「全部包」选择 `maomi-ui-plot`，按中文名、组件名或用途搜索。点每个示例下方的「查看代码」可以查看 TSX 和 CSS，复制到 NSH 工程时同时保存「复制 NSH 样式」给出的同名 `.css.ts`。

Gallery 收录 52 个公开组件、218 个独立示例，另有 4 个[综合案例](plot-studio.md)。下表按图表形态整理，参考 [Ant Design Charts 的分类目录](https://ant-design-charts.antgroup.com/components/overview/)。一种形态可以用多个图元，也有一个组件承担多种形态的情况。这里比较基础绘图任务，不衡量两套库的选项深度或性能。

## 按任务找示例

在 Gallery 中用中英文标题、组件名或示例标识查找。在「图表示例」里点结果，只会看到选中的示例和对应代码。页面上方可切换其他示例，点「显示全部」回到同一组件的全部案例。52 个组件每页都至少有 4 个示例。

| 搜索词 | 示例标识 | 试一试 |
| --- | --- | --- |
| 实时配置 | `PlotEditor` | 切换门店系列的图形和配色，点 TSX 复制当前组合图 |
| 粘贴 CSV | `EditorTable` | 在数据栏粘贴 Excel 选区，点应用，再撤销 |
| 导入 JSON | `EditorJson` | 把 threshold 从 75 改到 90，查看参考线 |
| 百万点时序 | `TimeSeriesPlot` | 点击「定位峰值」查看 734321 号采样，点全景返回 |
| 共享窗口 | `TimeSeriesLinked` | 放大压力曲线，观察同时间段的流量 |
| 分层布局 | `NetworkLayered` | 查看返工回路与隔离节点的自环 |
| 追溯上游 | `NetworkTrace` | 选中任务 D，切换到下游，查看 F、H 两项任务 |
| 框选放大 | `ComboBrushZoom` | 点击「放大选区」让客流和销售额一起切换到 08:00 至 12:00，再平移或复位 |
| 阈值线 | `ComboThreshold` | 切换「标注告警」，查看 140 的预警线与 166 的客流峰值 |
| 万点折线 | `ComboDense` | 打开「加载一万点」，聚焦图表后按 End 和左键查看最后两条原始记录 |
| 缺失值 | `ComboGaps` | 对照缺测时段的断线与跨缺口连接 |
| 三集合 | `VennThree` | 切换三方重叠人数，核对去重结果从 178 变到 184 |
| 站点聚合 | `MapCluster` | 展开聚合圆查看站点和各自吨数，点「返回全图」恢复 |
| 直方图 | `HistogramFilter` | 选择一个分箱查看落入该区间的原始样本 |
| 四象限 | `DotQuadrants` | 查看配送时长与距离的交叉分布 |
| 高峰时段 | `HeatAlert` | 只给访客数达到 55 人的格子加标签 |
| 原因 | `CauseEvidence` | 在鱼骨图里筛选已经核实的原因 |

## 独立运行

下载示例源码包后解压，在包含 `nsh.json` 的目录运行。已附本地组件源码和主题，使用 NSH 0.11.1。根目录 README 列出每个示例的中文标题、英文标题、代码和启动文件。

```sh
nsh run charts/PlotEditor/PlotEditor/App.tsx
nsh run charts/TimeSeriesPlot/TimeSeriesPlot/App.tsx
nsh run charts/NetworkPlot/NetworkTrace/App.tsx
nsh run charts/ComboPlot/ComboBrushZoom/App.tsx
nsh run charts/DotMap/MapCluster/App.tsx
nsh run charts/VennPlot/VennThree/App.tsx
```

从仓库重新生成示例工程时，运行 `node scripts/export-plot-examples.mjs`。加上 `--verify` 会检查类型并逐个启动示例。在 macOS 上还会打开一个隐藏的原生窗口验证默认入口。输出目录在 `output/plot-examples-*/Maomi-Plot-Examples` 下。每个案例按 Gallery 的「查看代码」提取，只包含自己的数据、交互、样式及启动文件，组件依赖共用。

## 从表格生成图表

[图表配置编辑器](../cases/gallery/PlotEditor.tsx) 生成 `ComboPlot` 的柱形、折线、面积和混合图。每个系列可选择左轴或右轴，设置单位、颜色、堆叠或虚线。图例、缩放、百分比和左轴参考线应用于整张图。可撤销最近 30 次修改。

1. 在「数据」粘贴带表头的 CSV 或 Excel 选区。首列是分类，其余列是数值系列，列名必须唯一。支持 1–5000 行和 1–12 个系列。保留 0，空数值留作缺测。再次导入时按列名沿用系列样式。
2. 点「应用」更新预览。格式不正确时原图保留，修改后可以再次应用。「放弃修改」恢复当前配置。
3. 「JSON」可保存和重新导入数据、样式与图表设置。「TSX」提供可以放进项目的 `MyChart` 组件。图下的「查看代码」展示如何接入编辑器本身。悬浮、临时隐藏系列及缩放位置只影响当前预览。

```tsx
import { createPlotConfig, PlotEditor } from "maomi-ui-plot";

export function SalesEditor() {
  const data = createPlotConfig("月份,销售,目标\n一月,36,40\n二月,45,42\n三月,51,48", "销售额与目标");
  return <PlotEditor initial={data} />;
}
```

也可以用 `parsePlotConfig` 读取 JSON，用 `plotConfigProps` 生成组件参数，或用 `plotConfigCode` 得到 TSX 文本。解析器只接受数据和展示字段，不执行用户输入。复制按钮需要宿主的剪贴板能力。

## 百万点时序

[TimeSeriesPlot](../cases/gallery/TimeSeriesPlot.tsx) 适用于等间隔单路信号。先对数组或 Float64Array 调用 `createSeriesIndex`，新数据到达时重建快照。用 `range` 和 `onRangeChange` 联动多个视窗，`from`、`to` 均为从 0 起算、包含端点的原始采样序号。可用 `formatIndex` 显示实际时间。持续流入的数据可使用[监控示例](plot-studio.md)的环形缓冲区。

拖动或聚焦后按 Shift 加方向键可选择范围，点「放大选区」看细节。「定位峰值」截取当前可见最大值附近至多 401 条样本。左右键逐条读取原始数据，Home、End 移到窗口两端。缺测区间保持断开。视图每列最多绘制 4 个点，最小值、最大值及缺测统计始终来自完整窗口。

执行 `node bench/plot/indexed.mjs` 可复测数据处理。一次本机 Node 26.15.1 实测中，100 万条含缺测的样本在 1000 列下生成 2355 个绘制点，索引和原始数据快照的类型化数组合计约 12.1 MiB，建索引约 23 ms。预热后 200 次不同窗口的统计与采样合计耗时 P95 为 0.77 ms。该计时不包括数据生成、界面布局和 Canvas 绘制，桌面交互可用 [design.steps](../apps/plot-studio/design.steps) 单独测量。

## 统计图表

| 用途 | 可运行的代码 | 在示例中可以做什么 |
| --- | --- | --- |
| 趋势 | [折线图](../cases/gallery/Line.tsx) · [面积图](../cases/gallery/Area.tsx) · [双轴图](../cases/plot-explorer.tsx) · [迷你图](../cases/gallery/TinyPlot.tsx) | 对照多条线、区间带、跨单位读数与紧凑指标 |
| 比较 | [柱状图和横向条形图](../cases/gallery/Bar.tsx) · [对称条形图](../cases/gallery/BidirectionalBarPlot.tsx) · [子弹图](../cases/gallery/BulletPlot.tsx) · [瀑布图](../cases/gallery/WaterfallPlot.tsx) | 对照班次、目标和库存变化。柱形和横条共用 Bar，分类轴分别设在 X 和 Y |
| 分布 | [散点图](../cases/gallery/Dot.tsx) · [矩阵热力图](../cases/gallery/Cell.tsx) · [直方图](../cases/gallery/HistogramPlot.tsx) · [箱线图](../cases/gallery/BoxPlot.tsx) · [小提琴图](../cases/gallery/ViolinPlot.tsx) | 检查离群值、分箱边界、密度和气泡大小 |
| 流程 | [漏斗图](../cases/gallery/FunnelPlot.tsx) · [桑基图](../cases/gallery/Sankey.tsx) | 切换转化率分母、调整流量分配 |
| 占比与层级 | [饼图](../cases/gallery/Pie.tsx) · [矩形树图](../cases/gallery/Treemap.tsx) · [旭日图](../cases/gallery/SunburstPlot.tsx) · [圆形打包图](../cases/gallery/CirclePackingPlot.tsx) · [韦恩图](../cases/gallery/VennPlot.tsx) | 查看层级预算和两到三个集合的重叠人数 |
| 极坐标 | [雷达图](../cases/gallery/RadialLine.tsx) · [玫瑰图](../cases/gallery/RosePlot.tsx) · [玉珏图](../cases/gallery/RadialBarPlot.tsx) | 比较维度、风频、多个任务的进度 |
| 指标和专题 | [仪表盘](../cases/gallery/GaugePlot.tsx) · [水波图](../cases/gallery/LiquidPlot.tsx) · [股票 K 线](../cases/gallery/CandlestickPlot.tsx) · [词云](../cases/gallery/WordCloudPlot.tsx) | 查看量程、阈值、开高低收及词频 |

## 关系图与地图

| 任务 | 示例 | 输入与边界 |
| --- | --- | --- |
| 层级浏览 | [思维导图](../cases/gallery/MindMapPlot.tsx) · [组织结构图](../cases/gallery/OrganizationPlot.tsx) · [缩进树图](../cases/gallery/IndentedTreePlot.tsx) | 用 root 传入单棵树。父节点通过 collapsed 和 onCollapsedChange 受控折叠 |
| 分类与因果 | [生态树图](../cases/gallery/DendrogramPlot.tsx) · [鱼骨图](../cases/gallery/FishbonePlot.tsx) | 输入已知层级。生态树对齐叶节点，鱼骨图交替排列上下分支。没有自动聚类或因果推断 |
| 流程与流量 | [流程图](../cases/gallery/FlowPlot.tsx) · [流向图](../cases/gallery/FlowDirectionPlot.tsx) | 输入有向无环图。按依赖层级布局，direction 切换方向。流向图用边宽和数字显示 weight |
| 一般网络 | [关系图](../cases/gallery/NetworkPlot.tsx) | 支持环形、自定义位置、静态力导向和分层布局。力导向适合小型网络，分层布局适合带回路的依赖关系 |
| 位置与范围 | [点地图](../cases/gallery/DotMap.tsx) · [区域地图](../cases/gallery/RegionMap.tsx) | 本地经纬度按经度、纬度排列，使用局部等距圆柱投影。点地图可传 outlines、center、zoom 和 clusterRadius，适合园区。暂不提供在线瓦片或跨日期变更线投影 |

`NetworkPlot` 设置 `layout="layered"` 后按有向依赖分层，循环内节点处于同一层，跨层连线会预留通道。配合 `directed` 显示箭头。通过 `trace` 选择 `upstream` 上游、`downstream` 下游或 `neighbors` 一跳邻居。`traceNetwork` 按广度优先顺序返回节点键，第一项为起点，每个节点只出现一次。`layeredLayout` 返回归一化坐标、连线路径及循环分组，每组包含对应的节点下标。节点键应唯一，缺少端点的边会被忽略。

## 一张图的完整用法

[组合图的 9 个示例](../cases/gallery/ComboPlot.tsx)包括柱线组合、百分比堆叠、不等间隔时间点与对数轴、当前视窗导出、阈值和峰值、缺口与阶梯线、联动视窗、密集采样、正负值分组。要接入相同能力，可在现有工程中使用以下组件。

```tsx
import { signal } from "nsh";
import { ComboPlot, type PlotInterval } from "maomi-ui-plot";

export function Orders() {
  const range = signal<PlotInterval | null>(null);
  return <ComboPlot legend zoomable summary="门店和线上订单占比"
    data={[
      { key: "a", label: "周一", values: { shop: 35, web: 65 } },
      { key: "b", label: "周二", values: { shop: 27, web: 18 } },
      { key: "c", label: "周三", values: { shop: 28, web: 42 } },
    ]}
    series={[
      { key: "shop", label: "门店", kind: "bar", stack: "orders" },
      { key: "web", label: "线上", kind: "bar", stack: "orders" },
    ]}
    annotations={[{ value: 60, label: "门店目标 60%" }]}
    percent formatTick={n => n + "%"} interval={range()} onBrush={range.set} />;
}
```

- **图例**　传入 legend 后，ComboPlot 自动生成图例。省略 hidden 时由组件管理隐藏项。需要共享时把 hidden 和 onHiddenChange 同时交给父组件。也可使用独立的 [PlotLegend](../cases/gallery/PlotLegend.tsx) 同时控制多图，图例至少保留一项。
- **分组和百分比**　同一轴、同一类型和同一 stack 的柱形或面积才能累计。percent 按当前可见项重新计算，正负值分开，零合计取零，折线保持原值。
- **坐标轴**　用 xScale="time" 按严格递增的 time 毫秒时间戳确定间距。刻度使用行的 label，应用决定日期和时区。yScale="log" 为左轴十进制对数，仅适用折线，非正值留空。右轴独立。labelAngle 支持自动、0 或 45 度，拥挤时会跳过标签。
- **选区和视窗**　interval 与 onBrush 按行键传递闭区间，反向拖动也有效。zoomable 提供放大、缩小、前后平移和复位。window 与 onWindowChange 可同步多个视窗，省略 window 使用组件内部状态。启用 zoomable 并传入 interval、onBrush 后可以放大选区。时间轴框选的边界取相邻时间点的中点。
- **标注**　annotations 接收参考线 `{ value, label, axis?, color? }` 或数据点 `{ at, series, label, color? }`。参考线参与对应轴量程计算，隐藏系列或移出视窗的数据点不显示。堆叠标注跟随当前可见的累计高度。标签位置不足时自动避让或隐藏。
- **折线**　系列的 curve 可选 linear、stepAfter 或 stepBefore。dashed 控制虚线。默认缺测断开，connectNulls 只连接两边的读数，缺失项依旧显示为横线。密集折线默认按当前像素列保留每段首尾与极值，读数和框选使用原始记录。传入 `sampling={false}` 关闭采样。柱形与面积不使用此采样规则。
- **悬浮与键盘**　使用共享画布的可交互图表支持鼠标悬浮、方向键、Home、End 和回车。tooltip={false} 隐藏浮层。formatTooltip 可同时定制浮层、固定读数和辅助技术朗读。选中、游标与跨图联动参见[专业图表示例](plot-studio.md#共用游标与日期选区)。
- **PNG**　使用 LinkedPlotProps 的图表传入 onExportImage 即可显示「导出 PNG」。回调收到二倍分辨率的 PNG Blob，包含当前可见系列、视窗和选区，省略图外控件、图例与悬浮提示。需要宿主支持离屏画布。示例只预览，点击复制按钮才会写入系统剪贴板。原生图元和静态仪表不提供这一回调。

## 数据约定

- **直方图**　histogramBins 接受有限观测，按等宽区间分箱。显式域外的样本不参与分母。每箱含左端点，最后一箱也含最大值。bins 取 1 至 1024 的整数，默认按样本数确定。
- **瀑布图**　传入变化量，首行也参与累计。total 行从零显示当时的余额，不会再次累加。缺失值保留前一余额。connectors 和 labels 分别控制连线和数值。
- **比较和转化**　对称条形图两侧输入均为非负数，共用零点和量程。子弹图的 thresholds 标记区间，target 标记目标。漏斗图以第一阶段或前一阶段为分母，分母缺失或为零时显示横线。
- **分布**　小提琴图使用高斯核估计，bandwidth 必须为正。每组按自己的峰值缩放宽度。箱线图的须线和离群值由 boxSummary 计算。
- **极坐标和集合**　玫瑰图默认按面积编码，可切换到半径。玉珏图用角度表示进度。二集合韦恩图按面积显示，交集不得超过较小集合。传入 third 后切到三集合示意图。intersection、third.withFirst 和 third.withSecond 都包含三方共同人数 third.all。vennRegions 将其拆成七个互斥区域，区域标注为人数，圆的面积不代表人数。数据矛盾时辅助函数抛出 RangeError，组件显示空态。水波图显示当前水位，超量时图形封顶，读数保留原值。
- **层级**　层级节点的 key 必须全局唯一。旭日图和圆形打包图按叶节点正数权重汇总，父节点不会重复计入。rootKey 选择子树，清空后显示全图。
- **词云**　按权重优先放置至多 160 个词，自动避让。放不下的词仍可通过键盘读取。
- **点地图**　clusterRadius 按屏幕像素指定聚合半径。点按输入顺序分组，以各组第一个点为锚点，选择半径内最近的组。缩放或改变宽度会重新分组。聚合圆内部是成员数，标签是数值合计。鼠标点击或回车触发 onClusterSelect，回调提供成员和经纬度算术平均中心。单个站点仍使用 onSelect。
