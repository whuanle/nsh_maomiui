# 桌面工作台试用

在 Windows 项目根目录运行 `nsh run`。首轮验证使用 NSH 0.8.1、1280 × 800 客户区和 100% 系统缩放。测试命令使用 PowerShell 7。

## 概览、分析与性能

示例的初始日期为 2026-12-21，最近七天收入为 248,600 元。点一次刷新，日期前进到 12-22，收入变为 262,970 元。切到分析，选择“近 7 天”可核对同一总额和七个单日数据点。30 天按每 5 天分组，90 天按每 15 天分组。两种周期各有六个点，切换时应同时更新横轴日期。转化率按整个区间的订单数除以总访客数。工作台使用本地样本，不会访问线上系统。

性能页显示打包时的 [Windows 测量结果](../bench/data-table/windows-results.ts)，打开页面不会运行测试。用 `./scripts/bench-data-table.ps1 -PublishSnapshot` 重新测量后构建应用，可更新界面。无数据场景可向 `App` 传入 `performanceReport={null}` 或将报告的 runs 设为空数组。构建时保留快照模块。计量口径和使用限制见[完整基准](../bench/README.md)。

## 演练环境与保存设置

组件索引提供 16 组示例。可按导出名搜索，按 Enter 进入首个匹配组。输入 `DiffView`，编辑草稿并切换到英文，确认文字保留、差异计数更新。输入 `Command`，在命令列表中键入 `save`，再切换语言，结果仍匹配“保存副本”。`DataTable` 组可直接打开订单页。查找 `Tree` 可切换原生与框架视图，部分对照样本保留中文。切换分组会卸载上一个示例，业务草稿需要由父级或 Store 保管。

在“组件演练”输入一段文字，依次切到深色、紧凑、English，检查标题、控件、选项和输入值。切换密度后按空格可重新打开菜单，Escape 关闭。高对比模式下检查订单号、坐标轴和弹窗文字。

演练页的外观、语言、密度和动效用于即时预览。“设置”单独保存语言、密度与通知。修改后点击其他页面，“继续编辑”保留草稿，“放弃”恢复上次保存值并前往所选页面。重置只恢复设置，不切换路由。保存成功后重新启动应用检验本地偏好。测试进程使用独立存储。

保存过程中继续修改时，只把提交时的快照记为已保存。后续修改会留下未保存提示。保存失败可重试。启动时延迟读取旧偏好，只合并用户尚未编辑的字段。这组时序可以通过 `nsh test tests/settings-flow.test.tsx` 重放。

## 订单、筛选与编辑

初始 53 条样本，每页 25 条。依次前进，范围应为 1–25、26–50、51–53。最后一页禁用下一页。更换每页数量回到第一页。按客户搜索，再叠加状态筛选，检查零结果和重置。切换页面再返回，应保留查询、排序和页码。

单击 Atlas Workshop，再按客户升序排列。它从第 4 行移动到第 1 行，详情仍指向 ORD-2026-1039。翻页离开选中订单所在页后详情应清空。双击一行或选中后按 Enter 打开编辑器。保存新客户名，刷新、切换页面并返回，检查修改仍在。若名称不再匹配当前查询，先清空筛选再检查。

编辑写入当前应用实例的内存仓库。重启恢复确定性样本，未接入外部订单服务。Windows 使用独立编辑窗，Web 使用内联编辑器。取消编辑时，Escape 只关闭上层确认框，明确放弃后才丢弃草稿。

### 全程键盘编辑

从首次打开的概览页开始，按 Tab 进入侧栏，按 ↓ 进入订单。在默认布局下连续按五次 Tab 经过搜索、状态、重置和刷新进入表格。按 ↓ 选择首行，再按 Enter 打开订单。Windows 编辑窗会请求激活，若没有输入光标，按一次 Tab 进入客户栏。

1. 在客户名末尾按 Backspace，把 `Northwind Studio` 改为 `Northwind Studi`。后台选中项仍是 ORD-2026-1042。
2. 按 Tab、Enter 打开“放弃编辑？”。此时焦点在“继续编辑”，Tab 和 Shift+Tab 只在两个按钮间循环。
3. 按 Escape 返回“取消”，输入内容仍在。按 Tab、Enter 保存。回到表格后按 ↓、Enter 应打开 Harbor Systems。

[键盘回归](../tests/orders-keyboard.test.tsx)检查客户名、选择和后续操作。`./scripts/check-order-focus.ps1` 在 Windows 浅色主题下采集七张图片，并按按钮实际位置检查焦点框四边。输出在 `output/verification/order-focus/`。

## 分栏和列表

运行 `nsh run cases/data-surfaces-case.tsx`。在原生和框架两种实现之间切换。选中树的节点后按方向键移动，按 Enter 激活。选择和展开状态放在案例父级，切换实现会保留，重启应用会重置。受控树传入 `selectedKey={null}` 表示清空。

在框架页拖动侧栏，宽度限制在 180–400 点，汇总面板高度限制在 200–360 点。隐藏后再显示，检查尺寸。框架在桌面配置了列宽或持久化时使用原生可调整面板，其他情况使用原生 SplitView。指定 `persistKey` 后，尺寸和折叠状态写入 NSH Storage。自动化把存储快照传入新窗口，另覆盖损坏的存储内容。不同布局应使用不同的键。

三栏案例中先隐藏中栏，拖动左栏，再恢复中栏。父级应保留中栏 200 点的首选宽度。受控方式如下，完整代码见 [ControlledColumns](../cases/data-surfaces-case.tsx)。

```tsx
const widths = signal<readonly number[]>([220, 200, 860]);
const showCustomer = signal(true);
return (
  <ResizablePanelGroup layout={widths()} onLayoutChange={widths.set} style={{ flex: 1 }}>
    <ResizablePanel fixed minSize={160} maxSize={300}><Text>订单</Text></ResizablePanel>
    <ResizablePanel fixed visible={showCustomer()}><Text>客户</Text></ResizablePanel>
    <ResizablePanel><Text>详情</Text></ResizablePanel>
  </ResizablePanelGroup>
);
```

子项数量和顺序必须固定。通过 `visible` 或 `collapsed` 切换显隐。完整的受控 `layout` 包含隐藏列，回调也返回全量首选尺寸。没有提供完整数组时，回调沿用宿主的可见列顺序。最终宽度还取决于可用空间和约束。

列表的 `renderCell` 每个复用槽只挂载一次，在 JSX 中使用 `item()`、`index()` 读取当前行。旧的 `renderItem` 接收值，行数据或位置改变时会重建该行内容。换序实测中 Windows 和 Headless 让实例跟随订单 ID，Web 等长替换保留原位置的实例。编辑草稿和选中状态应以业务 ID 保存在行组件外。NSH 0.8.1 的无障碍角色中，行标题用具名行和 cell 表达，分隔手柄用 adjustable。尚未实测读屏朗读顺序。

## 重放关键行为

```powershell
nsh test tests/environment.test.tsx --target windows
nsh test tests/settings-flow.test.tsx --target windows
nsh test tests/overlay-flow.test.tsx --target windows
nsh test tests/orders-flow.test.tsx --target windows
nsh test tests/layout-flow.test.tsx --target windows
nsh test tests/navigation.test.tsx --target windows
nsh test tests/workbench-flow.test.tsx --target windows
nsh test tests/showcase.test.tsx --target windows
./scripts/verify.ps1 -Targets headless,windows,web -Screenshots
```

最后一条命令执行类型检查、Release 构建、三端测试和 Windows 截图。查看 `output/verification` 下的环境记录、分端 XML、截图。非 Windows 主机去掉 `-Screenshots` 和 `windows`。测试目标 Windows 使用真实宿主，`open(..., { platform: "windows" })` 单独运行时仍是 Headless。

## 6c89ff1 验证记录

对提交归档独立构建，类型检查、Release 构建、Headless 45 项与 Web 45 项均通过。Windows 首次在设置离开确认和保存通知偏好处失败，两项单独连续 5 轮全部通过。在隔离副本中增加开关交互前后的日志后，完整 Windows 套件 45 项通过。未删除、跳过或放宽原有断言，初次失败原因未确定。

Windows 和 Web 均出现 Tokens 提示。Windows 截图确认了当前三种配色的文字和背景变化。未据此认定所有原生样式、真实输入法、系统读屏、高 DPI、多显示器或完整 RTL 均已通过验收。
