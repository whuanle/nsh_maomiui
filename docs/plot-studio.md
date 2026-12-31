# 业务统计与工业监控

在仓库执行 `nsh run cases/plot-studio-case.tsx`。工作台可以直接嵌入 [PlotStudio](../cases/plot-studio.tsx)。示例只依赖核心和 `maomi-ui-plot`，使用 NSH 0.11.1。模拟器在本机生成数据，绝不发设备控制指令。桌面窗口可切换全屏与配色，窄屏自动将排行移至图下。

1. **业务统计**默认选 6 月 8 日至 14 日、全部区域。销售额 71,317 元，对应 21 条明细。点击 6 月 11 日的柱形，表格剩 3 条，合计 11,174 元。也可用日期选择器操作。清除选区后选择华东，核对 22,944 元和 7 条明细。切换周次会同步清除日期。排名、指标和趋势使用同一筛选样本，单日选择仅下钻到明细。
2. **工业监控**提供正向接收与负向发送，每路可选 20、200、2000 Hz。开始时有 30 秒、每路 200 Hz 的合成历史。红虚线表示接收限值。注入尖峰后，112 MB/s 会触发报警。暂停只冻结画面，继续注入也能收到告警。定位尖峰、缩放至 1 秒、拖动滑块、以两倍速回放或恢复跟踪。当前读数靠近最新时间时，从保留区起点回放。
3. 注入乱序不会修改曲线，计数加一。模拟断线超过 1 秒显示过期，重连从当前时间继续。离线和超预算跳过的区间会留白，标题显示当前画面可见的缺口数。双向视图使用对称量程 ±120 MB/s，提示框同时显示主、副通道。副通道的最近显示点若时间不同则附上时间，若超出保留区或位于缺口中则显示横线。离开监控页释放计时器和待绘制的帧。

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
| SignalPlot | 传入经过裁剪的主 data 和可选独立时间线 secondary，range 以毫秒计，domain 和 limits 依次为量程及阈值。使用线性插值，禁止平滑制造极值 |
| PlotNavigator、plotViewport | 将视窗夹在保留区内。滑块操作只发送 onChange，父级独立决定暂停或跟踪。冻结时间超过容量后仍保留当前画面并提示快照过期 |
| createSampleBuffer | 每路独立的双 Float64Array 环形缓冲，原始存储约为容量 × 16 字节，第一次出现断流后按需增加容量 × 4 字节的分段索引。push(time, value, breakBefore?) 或 append(batch) 严格按时间递增。等于末点计 duplicate，早于末点计 late，非有限值计 invalid，覆盖最旧值计 evicted。断线补发遵守同一规则。超限按原始点计数，边界值视为正常 |
| splitPlotRuns、nearestPlotSample | 恢复采集时在首个点传 breakBefore 为 true，或在建缓冲区时设置原始最大间隔 maxInterval。降采样会把断点传到下一保留点，分段后分别绘制主副折线和填充。极小显示预算可能合并多个缺口。读取邻近点时跳过缺失区间 |
| sample、summary、stale | 闭区间先二分裁剪。sample 最少 4 点预算，保留首尾及顺序分桶的极值，输出不超过预算。summary 遍历全部可见原始值。stale(now, maxAge) 比较采集时间和调用方提供的时钟 |
| createPlotRefresh | request 合并为一帧，merged 累计重复请求，卸载时调用 dispose。示例每 50 ms 批量接收，积压单批最多处理 500 点，计入跳过数。绘制至少间隔 100 ms，每路最多提交 700 点 |
| summarize、groupSummary、windowSummary | 跳过缺失和非有限值，单独计 missing。空集 sum 为 0，均值与极值为 null。时间窗为 UTC 毫秒左闭右开，支持自定义锚点。当地日历、夏令时及不同单位由应用先对齐 |
| quantile、relativeChange、movingAverage | 分位数按排序后位置线性插值。同比或环比先匹配基期，差值除以基期绝对值，基期为零或缺失返回 null。移动平均按最近 N 行中的有效值计算，不足 N 行时使用已有行 |

四种组件均支持 class、classList 与组件的 .styles 规则。原有 Plot、Bar、Line、Area 等入口保留。多个通道可以共享一个视窗状态，刷新时只从缓冲区读取所需区间。基准程序公开了多图布局和数据访问方法。

## 回归与性能

```sh
node --test tests/plot-series.test.mjs
nsh test tests/plot-studio.test.tsx
nsh test --target macos --headless tests/plot-studio.test.tsx
node --expose-gc bench/plot.mjs
nsh test --target macos --headless --fps -v bench/plot-wall.tsx < bench/plot-steps.js
```

PowerShell 可用 `Get-Content -Raw bench/plot-steps.js | nsh test --target windows --headless --fps -v bench/plot-wall.tsx`。Windows 和 Web 数据仍需独立采集。

Apple M1 Max，32 GB，macOS 27.3.1，NSH 0.11.1，1120 × 830 点，AppKit 离屏窗口。平台测试覆盖了条件筛选、图表点击、明暗切换、缩放、暂停、拖动、回放、告警和重连，3 项通过。以下时间均为本次实测，计到下一次 requestAnimationFrame 回调，未测屏幕像素出现的实际延时。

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

## 后续可独立验收项

- 图形类型继续覆盖 K 线、箱线和关系图等组合，补齐统一图例与框选。统计组件补充跨时区日历、同比基期对齐测试。
- 大屏扩展可配置布局、排行钻取、多图十字线同步和导出。
- 独立记录并导出丢包起止时间，便于精确核对采集事件。设备下发、审批和回读不属于当前只读模拟器。
- 按平台记录数小时驻留基线、真实采集到屏幕延迟和多显示器缩放。

## 持续运行检查

用 `node bench/plot-soak.mjs` 在当前桌面宿主持续绘制 32 路模拟读数，默认 180 秒，也能指定时长，例如 `node bench/plot-soak.mjs 600`。各通道每 125 ms 加入 250 点，在 8192 点环形缓冲区取 200 个显示点。每 80 次提交输出累计点数与采集至下一帧回调的 P95。最后按停止并验证 Idle。标准输出提供 JSON 摘要，原始 NSH 日志保存在 `.nsh/plot-soak-<目标>.log`，同一目标复测前应先保存需要对照的日志。

本机 macOS 27.3.1 arm64 实测 180 秒，完成 18 批统计，共 1152 万点。178 个进程内存样本中，预热后 10 个样本的中位值为 63.0 MB，停止前约 10 秒的中位值为 62.9 MB，峰值 63.1 MB，停止后 49.9 MB。在这个观察区间内没有出现随缓冲区重复覆盖持续增长的趋势。

该轮同时有构建及浏览器测试，每批 P95 为 85.05–103.25 ms，部分超过前述 90 ms 的排查线。结束并行构建后单独再测 52 秒，共 320 万点，5 批 P95 在 88–89.05 ms 之间，峰值 62.0 MB。与短测环境不同，不能把差异全部归因于构建任务。建议在目标 Windows 设备按相同窗口、背景负载和持续时间复测。这里记录的时间包含 JS 处理与宿主帧调度，未测量真实设备到物理屏幕的端到端延迟。
