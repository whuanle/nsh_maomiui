# 专业图表、统计分析和工业监控

要查单个组件的用法，在仓库根目录执行 `nsh run Gallery.tsx`，筛选 `maomi-ui-plot`。在[图表组件与图元示例](gallery.md#逐个查看图表组件)中可以操作每个组件，查看和复制 TSX 及样式。在「图表与监控」里可继续体验以下综合案例。

[选图与交互指南](plot-gallery.md)按任务列出图表入口，说明图例筛选、时间轴、百分比堆叠、视窗和 PNG 导出。

在 [Maomi Insights](../apps/plot-studio/README.md) 中点「图表设计」，可从当前周的能源数据生成组合图和 TSX，查看生产依赖关系或检查百万点信号。详见[图表配置](plot-gallery.md#从表格生成图表)和[时序窗口](plot-gallery.md#百万点时序)。

执行 `nsh run cases/plot-studio-case.tsx`，或在工作台打开 [PlotStudio](../cases/plot-studio.tsx)。这个独立示例只依赖核心与 `maomi-ui-plot` 的公开入口。桌面独立窗口可切换全屏、深色和高对比度。示例用本机模拟数据，所有设定与回执都在内存中处理。

## 业务统计

示例将样本按 UTC+8 日历日分组。先选周次、区域和统计日，再从同一组记录计算指标、销售趋势、区域排行和明细。点击柱形或用明细区的日期选择器可单独筛选明细，点击“仅统计这一天”再把日期应用到整页。点击排行中的金额可切换到该区域，再次点击回到全部区域。切换周次会清除日期，清除选区会保留周次和区域。

| 2026 年样本 | 销售额（元） | 2025 年同期（元） | 同比 | 周环比 | 明细 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 6 月 8 日至 14 日，全部 | 71,317 | 63,025 | +13.2% | +26.5% | 21 |
| 6 月 11 日，全部 | 11,174 | 9,849 | +13.5% | +43.2% | 3 |
| 6 月 8 日至 14 日，华东 | 22,944 | 19,008 | +20.7% | +25.3% | 7 |

可在三日均线和上年同期折线间切换。6 月 1 日至 7 日没有上周基期，显示“无上周数据”。销售、生产和缺口记录均能从当前筛选结果生成 CSV。点“导出 CSV”预览可选择的文本，只有点击“复制 CSV”才请求写入系统剪贴板。日期带年份，数值不带千分位或单位，缺失值留空。

## 专业图表

[PlotExplorer](../cases/plot-explorer.tsx) 可独立嵌入页面，组合图、箱线图与 K 线共用七个日期。打开后中区合计 1,115 件，一次合格率 91.1%。地图使用虚构园区，关系图的箭头表示配送方向。点击任一地区或路线节点会切换图表、统计与表格的样本。

- 合格与待复检可分组或堆叠，线速使用右轴，绿带标出 45 至 50 m/min。图例可隐藏系列，至少保留一项。坐标轴、阈值带与光标读数随可见系列更新。合格率及生产总量始终基于所选班次的完整原始记录。
- 鼠标悬停或聚焦后用左右键、Home 和 End 移动十字线，点击或回车固定日期。拖动、反向拖动或按 Shift 加左右键框选，松手后更新仪表、区域产量、散点和明细。按 Esc 清除当前框选。点击“放大选区”裁剪三张日期图，点击“显示全部”恢复，重置视图还会恢复默认图例与区域。
- 选中 6 月 11 日至 13 日后，三班合格件共 471 件。6 月 11 日有 163 件合格、7 件待复检，线速 54 m/min，箱线图保留一个离群点。明细导出使用完全相同的日期闭区间。

## 工业监控

1. 初始填入 30 秒合成历史，每路 200 Hz。正值为接收，负值为发送，量程 ±120 MB/s。可切到 20 或 2,000 Hz。图例能独立隐藏接收或发送，至少保留一路。红色水平虚线为接收上下限 12 和 85，竖线标出最近超限事件。提示框同时给出主副通道，副通道最近显示点若时间不同则附上时间，超出保留区或位于缺口中显示横线。
2. 注入尖峰后 112 MB/s 触发原始数据告警。暂停只冻结画面，继续注入仍能收到告警。可定位尖峰、缩放到 1 秒、拖动滑块、以两倍速回放或恢复追踪。靠近最新时间时从保留区起点回放。暂停过久会提示快照已移出缓冲区。
3. 可注入乱序、重复和无效值，核对各自计数。断线超过 1 秒显示过期，重连从当前时间继续。断线与超预算区间留白，标题显示当前画面可见的缺口数。数据完整性面板保留最近 20 次缺口的起止时间及原因，点击“查看区间”回查保留范围内的数据。CSV 的 `before_ms` 与 `after_ms` 是缺口两端的实际采样时间，单位为 Unix 毫秒。超预算会记录跳过点数，断线数量未知，留空。页面缓存失活、后台或最小化时暂停模拟计时器，恢复后沿用积压上限处理。离开监控页释放计时器和待绘制的帧。

### 本地设定和回执

开启“模拟设定”，可用预设或滑块把目标设为 36 至 60 MB/s 的整数。关闭模拟操作权限后请求会被阻止。开启权限并点击“请求变更”后，还须显式确认发送。确认前可以取消。等待回读时锁定目标和场景，断线或撤回权限会使当前请求失效。

[应用层模拟器](../cases/plot-controller.tsx) 持有计时器，[请求状态](../cases/plot-device.ts) 校验请求序号及期限。默认上次回读 46，目标 54，正常、拒绝与偏差场景在约 520 ms 后返回。超时场景没有回读，1,500 ms 到期。正常回读 54，偏差场景回读 57 并提示不一致，拒绝或超时保留原回读。逾期、重复和旧编号回执均不能覆盖新请求。只有有效回读会更新后续模拟采集的基准。最新实测值来自采样缓冲区，暂停查看历史也会独立更新。

## 监控大屏

[PlotWall](../cases/plot-wall.tsx) 可独立嵌入，八台模拟网关每路 2 Hz，在固定 120 点缓冲区截取最近 30 秒。选择网关后，波形、实时仪表、视窗峰值和告警操作同步切换。点击“注入尖峰”，确认告警只清除所选网关的待确认状态，历史曲线和最近 24 条事件记录仍保留。不同网关的告警可分别处理。这里的“暂停模拟”同时停止时钟和采集，便于展示静态快照。

宽度不足 690 点时波形、仪表和事件区域纵向排列，达到 1,350 点时网关面板改用四列。图表高度随窗口调整，短窗口默认紧凑布局，也可手动切换。模拟时钟在页面失活、应用进入后台、窗口最小化或离开大屏时停止。

## 图元示例

运行 `nsh run cases/plot-marks-case.tsx`，或把 [PlotMarks](../cases/plot-marks.tsx) 嵌入页面。该文件只引用 NSH、Maomi UI 和 maomi-ui-plot 的公开入口。切换周一和周二核对总产量 421 和 444 件。悬停或聚焦图表后用方向键读取各项。切换空数据、加载中和重置，或者重播进入动效。减少动态效果时直接更新。

| 组合 | 使用的图元 |
| --- | --- |
| 计划与实际 | 网格 Grid、坐标轴 PlotAxis、计划柱 Bar、差值线 Rule、实际面积 Area、折线 Line、点 Dot、峰值标签 PlotLabel |
| 班次热力图 | Cell、PlotAxis |
| 产量占比 | Pie、Arc |
| 产能对照 | RadialGrid、RadialLine |
| 质检流向 | Sankey |
| 产线面积 | Treemap |

六张图共享 Plot 的状态显示和 PlotAppearScope 的动效作用域。回归测试运行 `nsh test tests/plot-marks.test.tsx`。

## 接入

```tsx
import { signal } from "nsh";
import { TrendPlot, createSampleBuffer, type TrendDatum } from "maomi-ui-plot";

export function Orders() {
  const selected = signal<string | undefined>(undefined);
  const days: TrendDatum[] = [
    { key: "a", label: "周一", value: 320, comparison: 240 },
    { key: "b", label: "周二", value: 410, comparison: 320 },
  ];
  return <TrendPlot data={days} summary="订单量与上周对比"
    selected={selected()} onSelect={selected.set} />;
}

const channel = createSampleBuffer({ capacity: 8192, upper: 85, onAlarm: point => console.log(point.time) });
channel.append([{ time: 100, value: 24 }, { time: 101, value: 95 }]);
const raw = channel.summary();
const display = channel.sample(600, { from: 100, to: 101 });
```

| 公开入口 | 用法和约定 |
| --- | --- |
| PlotMetric | 提供 label、value、可选 detail 与 alert。调用者负责翻译和单位换算 |
| TrendPlot | 受控 selected 匹配唯一 key。onSelect 只报告未选中的点，悬停和外部更新均不会回调。comparison 默认与柱形共轴，可传 dualAxis 使用独立右轴 |
| SignalPlot | 传入经过裁剪的主 data 和可选独立时间线 secondary，range 以毫秒计，domain 和 limits 依次为量程及阈值。hidePrimary 隐藏接收曲线及限值，alarmTimes 是告警毫秒时间戳数组。按原始采样顺序直线连接，断点分段 |
| PlotNavigator、plotViewport | 将视窗夹在保留区内。滑块操作只发送 onChange，父级独立决定暂停或跟踪。冻结时间超过容量后仍保留当前画面并提示快照过期 |
| createSampleBuffer | 每路独立的双 Float64Array 环形缓冲，原始存储约为容量 × 16 字节，第一次出现断流后按需增加容量 × 4 字节的分段索引。push(time, value, breakBefore?) 或 append(batch) 严格按时间递增。等于末点计 duplicate，早于末点计 late，非有限值计 invalid，覆盖最旧值计 evicted。断线补发遵守同一规则。超限按原始点计数，边界值视为正常 |
| splitPlotRuns、nearestPlotSample | 恢复采集时在首个点传 breakBefore 为 true，或在建缓冲区时设置原始最大间隔 maxInterval。降采样会把断点传到下一保留点，分段后分别绘制主副折线和填充。极小显示预算可能合并多个缺口。读取邻近点时跳过缺失区间 |
| sample、summary、stale | 闭区间先二分裁剪。sample 最少 4 点预算，保留首尾及顺序分桶的极值，输出不超过预算。summary 遍历全部可见原始值。stale(now, maxAge) 比较采集时间和调用方提供的时钟 |
| createPlotRefresh | request 合并为一帧，merged 累计重复请求，卸载时调用 dispose。示例每 50 ms 批量接收，积压单批最多处理 500 点，计入跳过数。绘制至少间隔 100 ms，每路最多提交 700 点 |
| summarize、groupSummary、windowSummary | 跳过缺失和非有限值，单独计 missing。空集 sum 为 0，均值与极值为 null。时间窗为 UTC 毫秒左闭右开，支持自定义锚点。当地日历使用 compareCalendar，不同单位由应用先统一 |
| quantile、relativeChange、movingAverage | 分位数按排序后位置线性插值。同比或环比先匹配基期，差值除以基期绝对值，基期为零或缺失返回 null。移动平均按最近 N 行中的有效值计算，不足 N 行时使用已有行 |

### 共用游标与日期选区

```tsx
import { signal } from "nsh";
import { ComboPlot, type PlotInterval } from "maomi-ui-plot";

export function Throughput() {
  const cursor = signal<string | null>(null);
  const interval = signal<PlotInterval | null>(null);
  return <ComboPlot summary="合格件、返工件与线速"
    data={[
      { key: "mon", label: "周一", values: { ok: 102, redo: 7, speed: 49 } },
      { key: "tue", label: "周二", values: { ok: 117, redo: 3, speed: 54 } },
    ]}
    series={[
      { key: "ok", label: "合格", kind: "bar", stack: "output" },
      { key: "redo", label: "返工", kind: "bar", stack: "output" },
      { key: "speed", label: "线速", kind: "line", axis: "right", unit: " m/min" },
    ]}
    cursor={cursor()} onCursorChange={cursor.set}
    interval={interval()} onBrush={interval.set} />;
}
```

日期型组件使用唯一字符串 `key` 标识每行，`label` 用于显示。相邻图使用相同的键与顺序即可共享 `cursor`、`selected` 和 `interval`。省略 `cursor` 时组件管理自己的光标，传入 `null` 时回到固定选点。用户操作通过 `onCursorChange`、`onSelect` 和 `onBrush` 回传，单纯更新外部属性不会触发对应回调。闭区间 `{ from, to }` 按行序排列，反向拖动同样适用。框选与缩放分开，应用决定如何裁剪数据。

| 新增公开入口 | 数据约定 |
| --- | --- |
| ComboPlot、comboLayout | 每行 `values` 按系列键取值。柱形按同一轴与显式 `stack` 分组，正负分别累积。缺失值跳过，折线不跨空值连接。`hidden` 接收系列键数组，`bands` 按轴裁剪到可视范围，不改变数据量程 |
| BoxPlot、boxSummary | 支持外部给出的 low、q1、median、q3、high 和可选 outliers。原始样本可由 boxSummary 计算线性插值四分位数，须线取 1.5 倍四分位距围栏内的最远观测。全缺失返回 null |
| CandlestickPlot | 输入 open、high、low、close。缺失或高低值无法包含开收值时跳过该行绘制。上涨空心，下跌实心 |
| GaugePlot | 输入 value、可选 min、max、target、bands 和 format。指针限于量程，文本保留实际值。缺失值显示横线 |
| NetworkPlot | nodes 中每个节点有唯一键，可选 0 至 1 范围的 x、y，否则按圆形布局。edges 按 from 和 to 引用节点，weight 对应线宽，directed 显示方向 |
| RegionMap、containsRegion | 调用方传每个区域的经纬度环、标签锚点与数值。使用局部等距圆柱投影，填充与拾取使用同一奇偶规则，支持孔洞和分离岛屿，重叠时先命中最上层。适用于局部园区，不处理跨日期变更线的全球地图，无在线地图源 |
| compareCalendar | 按当地自然日先求和，再按 day、week、month 或 year 查找对应日。时间为 Unix 毫秒，offsetMinutes 为 UTC 向东的分钟数，默认 0，也可传逐时间戳的偏移函数处理夏令时。闰日或月末缺失不顺延。基期缺失或为零时 change 为 null。有效差值除以基期绝对值，返回小数，显示百分比前乘 100 |

图表支持 `class`、`classList` 与组件的 `.styles` 规则。原有 Plot、Bar、Line、Area 等入口保留。多个通道可以共享一个视窗状态，刷新时只从缓冲区读取所需区间。基准程序提供多图布局和数据访问方法。

## 回归与性能

```sh
nsh check
node --test tests/plot-*.test.mjs
nsh test tests/plot-*.test.tsx
nsh test --target macos --headless tests/plot-*.test.tsx
nsh test --target web --headless --browser "$CHROME_HEADLESS_SHELL" tests/plot-*.test.tsx
nsh test --target macos --headless -v cases/plot-studio-case.tsx < bench/plot-fullscreen.js
node --expose-gc bench/plot.mjs
nsh test --target macos --headless --fps -v bench/plot-wall.tsx < bench/plot-steps.js
```

Web 命令要求包含 Web 目标的 NSH 和指向本机 Chrome Headless Shell 的环境变量。桌面全屏脚本使用宽于 1,120 点的显示区域，检查进入全屏、恢复尺寸和保留暂停状态。Apple M1 Max 的 AppKit 隐藏窗口实测波形宽度为 647.5 → 1,225.5 → 647.5 点，另核对了 620 × 820 与 1,600 × 920 的自适应布局。

PowerShell 可用 `Get-Content -Raw bench/plot-steps.js | nsh test --target windows --headless --fps -v bench/plot-wall.tsx`。Windows 和 Web 性能数据仍需独立采集。

Apple M1 Max，32 GB，macOS 27.3.1，NSH 0.11.1，1120 × 830 点，AppKit 离屏窗口。下表为早期固定压力档位记录，计到下一次 requestAnimationFrame 回调，未测屏幕像素出现的实际延时。

| 历史点 | 原生应用生成及采样 ms | 至下帧 ms | Node 全量复制 ms | Node 保峰采样 800 点 ms |
| ---: | ---: | ---: | ---: | ---: |
| 10,000 | 8 | 19 | 1.416 | 0.529 |
| 100,000 | 63 | 79 | 7.788 | 1.408 |
| 1,000,000 | 451 | 459 | 49.035 | 7.682 |

100 万点同步载入会明显阻塞 UI，建议应用端分批导入。Node v26.15.1 的序列基准模拟 600 批，8 和 32 路分别测每路 200、2,000、10,000 Hz。在 32 路 10,000 Hz、每批间隔模拟为 100 ms 时，处理加采样 P95 2.669 ms，实测吞吐约 1,264 万点/秒。每路容量 8,192，六次 GC 后堆从 7,788,120 至 7,793,936 字节，包含基准记录数组。吞吐仅代表 Node 数据层。

| AppKit 并发曲线 | 每路采样 | 每批上限 | 实际渲染帧率 | 80 批至下帧 P95 | 末段 CPU 与内存 |
| --- | --- | --- | --- | --- | --- |
| 8 | 2,000 Hz | 200 点 | 7–8 fps | 33 ms | 18–22%，约 64 MB |
| 32 | 2,000 Hz | 200 点 | 7–8 fps | 64 ms | 47–50%，约 70 MB |

墙面程序每 125 ms 批量更新 250 个原始点，连续运行每档约 10 秒，足以覆盖两轮缓冲区。长时间驻留、集成显卡和窗口遮挡仍需复测。先以 8 路、8 Hz、每路 8,192 点为默认预算，若同机重复测量 P95 超过 50 ms 或 32 路超过 90 ms，排查 GC 和过量绘制。

同一监控台每路 2,000 Hz 测试中，原版每 50 ms 重绘，NSH 约 40 fps，CPU 26–34%，连续输入时自动化等待稳定超时。将采集和绘制分离、约束显示点数并保留副曲线后，宿主约 13–15 fps，CPU 11–13%，缩放命令至测试步骤返回从 4,093 ms 降到 314 ms。该耗时包含自动化等待。内存分别约 84–90 MB 与 85–90 MB，未能说明长时内存趋势。

## 后续独立验收方向

- 图表与地理数据可另测跨日期变更线的全球投影、大规模外部行政区边界及标签避让。
- 统计分析可对照业务方提供的节假日日历和外部汇总结果，校验特殊基期规则。
- 大屏和工业接入可分别核对多显示器缩放，以及真实设备的协议、授权、回执和物理采样延迟。
- 性能可在目标 Windows 机器按相同数据与窗口重复测数小时驻留，并对照端到端采集延迟。

## 持续运行检查

用 `node bench/plot-soak.mjs` 在当前桌面宿主持续绘制 32 路模拟读数，默认 180 秒，也能指定时长，例如 `node bench/plot-soak.mjs 600`。各通道每 125 ms 加入 250 点，在 8192 点环形缓冲区取 200 个显示点。每 80 次提交输出累计点数与采集至下一帧回调的 P95。最后按停止并验证 Idle。标准输出提供 JSON 摘要，原始 NSH 日志保存在 `.nsh/plot-soak-<目标>.log`，同一目标复测前应先保存需要对照的日志。

本机 macOS 27.3.1 arm64 实测 180 秒，完成 18 批统计，共 1152 万点。178 个进程内存样本中，预热后 10 个样本的中位值为 63.0 MB，停止前约 10 秒的中位值为 62.9 MB，峰值 63.1 MB，停止后 49.9 MB。在这个观察区间内没有出现随缓冲区重复覆盖持续增长的趋势。

该轮同时有构建及浏览器测试，每批 P95 为 85.05–103.25 ms，部分超过前述 90 ms 的排查线。结束并行构建后单独再测 52 秒，共 320 万点，5 批 P95 在 88–89.05 ms 之间，峰值 62.0 MB。与短测环境不同，不能把差异全部归因于构建任务。建议在目标 Windows 设备按相同窗口、背景负载和持续时间复测。这里记录的时间包含 JS 处理与宿主帧调度，未测量真实设备到物理屏幕的端到端延迟。

### 环形缓冲区取样复测

本次优化把每个桶内的逻辑位置转换改成一次物理游标移动。高低值留在局部变量中，选中索引后再读取完整采样。相同极值仍取最早读数。用 `node --test tests/plot-series.test.mjs` 对照逐点参考算法，覆盖绕回、间隙、相等值及截取历史区间。

同一台 M1 Max，32 GB，NSH 0.11.1，2× 隐藏 AppKit 窗口，运行 `nsh test --target macos --headless --fps -v bench/plot-wall.tsx < bench/plot-steps.js`。两次均采用 1120 × 830 点，时间单位为毫秒。

| 负载 | 优化前 | 优化后 |
| --- | ---: | ---: |
| 1 万点同步载入至下一帧回调 | 19 | 20 |
| 10 万点 | 61 | 60 |
| 100 万点 | 539 | 480 |
| 8 路实时，80 批 P95 | 29 | 25 |
| 32 路实时，80 批 P95 | 78.05 | 48 |

单图载入含渲染调度，单次测量有波动。百万点仍建议分批导入。在 Node v26.15.1 用 `node --expose-gc bench/plot.mjs` 单独测 32 路、每路 10,000 Hz、10 Hz 提交、600 帧。处理与采样 P95 从 2.847 ms 变为 1.959 ms，吞吐从 1,173 万点/秒变为 1,814 万点/秒。

长测使用上述 32 路、每路 2,000 Hz 配置。每 80 次提交为一组，只累计完整分组。内存列依次为预热后和末尾各十个样本的中位数、峰值和停止后进程内存，单位 MB。

| 命令与版本 | 组数 | 累计点数 | 各组 P95 最小 / 中位 / 最大 ms | 内存样本数 | 预热 / 末尾 / 峰值 / 停止 |
| --- | ---: | ---: | ---: | ---: | --- |
| `node bench/plot-soak.mjs 1800` 优化前 | 179 | 114,560,000 | 61 / 65 / 192 | 1741 | 62.1 / 58.0 / 67.1 / 49.0 |
| `node bench/plot-soak.mjs 300` 优化后 | 30 | 19,200,000 | 40 / 48.1 / 63.1 | 293 | 68.4 / 59.4 / 68.4 / 50.4 |

两段均未观察到内存随覆盖次数持续增长。长测期间也在运行自动化和打包，观察时长和负载有差异。优化前个别分组超过 90 ms，下一帧未返回时会跳过定时器触发，因此点数按实际日志记录。不要用两段 P95 的比值估算固定加速比，也不能把测试当作硬实时保证。
