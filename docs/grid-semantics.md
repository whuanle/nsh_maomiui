# 按业务键读取表格

NSH 0.11.1 会把固定列和可滚动区域分别组织成行。一张订单的单号和状态可能出现在两条无障碍行中。Maomi 在真实文本单元格上标记表格 ID、业务行键和列键。外部读取器可以验证两个字段是否属于同一条记录，无需截图或坐标。

## 应用接入

```tsx
import { DataTable } from "maomi-ui";

const orders = [
  { id: "PO-103", state: "已取消" },
  { id: "PO-104", state: "处理中" },
];

export function OrderList() {
  return <DataTable
    testID="orders" accessibilityLabel="订单"
    semanticRowKey={order => order.id}
    columns={[
      { key: "id", title: "订单号", width: 150, fixed: true },
      { key: "state", title: "状态", width: 120 },
    ]}
    rows={orders} style={{ height: 240 }}
  />;
}
```

为表格提供窗口内唯一的 `testID`。行键必须是稳定、非空、可公开的唯一字符串。避免序号、姓名、密钥及任何不允许出现在系统树、日志和导出文件中的值。编码可以解码，不能用于保密。标题可以翻译，列键保持稳定。数组行也可以使用，例如[工作台](../src/workbench/pages/Orders.tsx)的 `row => row[0]`。

同时提供两项配置时启用。默认文本单元格按视口渲染，通过 `dataStart` 换算当前数据窗口，加载期间不为未就绪记录生成 ID。固定列保持固定。排序表头在设置 `onSortChange` 后显示具有本地化操作名称的排序按钮，例如“按订单升序排列”。选中列、排序与数据源仍由原有调用方控制。

自定义 `renderCell`、列级 `renderCell` 和 `renderHeaderCell` 保留优先级。在自定义内容的实际可读节点上自行调用 `gridCellID`，并给可操作子控件单独命名。启用默认行键后，正文由框架的 Text 渲染，依赖原生逐格颜色或特殊文本样式的项目应验证外观或保留自定义渲染器。未启用时沿用原生默认渲染。

## 在客户端按行查询

以下代码以一次窗口读取为单位。调用方应先限定到授权的窗口和表格，只传入允许访问的节点。标识格式为 `maomi-cell:<表格>:<行键>:<列键>`。每段分别按 UTF-8 百分号编码，保留字母、数字和 `-._~`。使用工具函数生成与解析。

```ts
import { createSemanticReader, gridCellID, parseGridCellID } from "maomi-ui";

const reader = createSemanticReader();
const id = gridCellID({ grid: "orders", row: "PO-103", column: "state" });
const identity = parseGridCellID(id);
reader.capture([
  { id, name: "已取消" },
  { id: gridCellID({ grid: "orders", row: "PO-103", column: "id" }), name: "PO-103" },
]);
const row = reader.row("orders", "PO-103", ["id", "state"]);
if (row.status === "ok") console.log(identity?.row, row.cells.state.name);
const previous = reader.find(id);
reader.clear();
if (previous.status === "ok") console.log(reader.resolve(previous.ref).status); // stale_ref
```

每个窗口使用独立 reader。每次 `capture` 替换整份索引，旧引用全部失效。引用只在当前进程的当前快照中可用，不能序列化后作为操作凭证。断连、卸载或撤权时调用 `clear()`。读取器不会主动感知界面变化，也不执行写入。

| 返回值 | 客户端处理 |
| --- | --- |
| `ok` | 请求的目标唯一且存在。名称可能因隐私策略省略，不能把缺失的名称当作空字符串 |
| `missing` / `hidden` | 确认分页、滚动范围、筛选和隐藏列，必要时在允许范围内重新定位 |
| `ambiguous` | 同一 ID 重复。检查窗口范围、重复行键或重复列键，禁止默认取首项 |
| `incomplete` | 上游截断时传入 `capture(nodes, { truncated: true })`，缩小范围后完整重读 |
| `stale_ref` | 引用过期或来自其他窗口。重新读取并核对目标 |

读取器只能判断本次采集范围内的唯一性。相同业务键在未加载分页中的冲突应由数据源防止。UIA 跨进程查询和 NSH 快照均不提供事务性写入保证。

## 不使用 OCR 的实测路径

**Windows**　在 PowerShell 7.2+ 中，打开工作台的订单页。以下命令要求仅运行一个 NSH 开发宿主。

```powershell
$apps = @(Get-Process -Name nsh-windows-host)
if ($apps.Count -ne 1) { throw '请先确定目标进程' }
./scripts/read-window.ps1 -ProcessId $apps[0].Id -AutomationId orders-data-table -RowKey ORD-2026-1039 -Columns id,status -IncludeNames
pwsh -NoProfile -File scripts/check-windows-automation.ps1
```

首条查询只返回指定单元格。缺列、重复、不可见或密码目标会中止读取。默认省略名称，公开 ID 仍可见。脚本最后一条独立启动测试宿主并检查两条订单，不操作用户原有窗口。

**Web**　以下命令需要本地 Python 3.9+、Playwright 与 Edge。省略 `--channel msedge` 使用 Playwright 自带的 Chromium。测试只访问本地打包资源。

```powershell
nsh --offline package App.tsx --target web --out output/verification/maomi-semantics/web
python scripts/check-web-automation.py "output/verification/maomi-semantics/web/Maomi NSH UI" --channel msedge
```

可通过 `get_by_test_id` 查询单元格，也可在具有正确角色的控件内查找子目标。Select 在当前显示文本上提供 `<testID>:value`。例如在“状态”组合框内查找 `orders-status-filter:value`。Windows UIA 中沿这个文本的父级找到 ComboBox，再检查其原生操作模式。文本本身不执行展开。

**检查器**　使用 Node.js 22.18+ 运行以下命令。打开输出的 HTML，选择“表格行”，搜索 `Atlas`。点击记录可同时高亮固定列与滚动区的四个文本框，点击字段跳回布局节点。JSON 中的 `gridRows` 只包含可核验的已挂载单元格，原始 `semantics` 保持原样。去掉 `--names` 可省略名称。截图仍包含界面内容，使用 `--headless` 只生成 JSON。

```powershell
node scripts/inspect-ui.mjs --press id:nav-orders --wait "role:cell[ORD-2026-1042]" --names
```

## 复测宿主原始行结构

```powershell
@'
for (const id of ["plain", "fixed"]) {
  const rows = app.accessibility("id:" + id).children.filter(n => n.role === "row");
  console.log(id, JSON.stringify(rows.map(r => r.children.filter(c => c.role === "cell").map(c => c.name))));
}
'@ | nsh test cases/native-grid-semantics.tsx
```

在 0.11.1 的普通表格中，K02 和 Done 同行。启用固定列后两者分离。[最小用例](../cases/native-grid-semantics.tsx)只引用 NSH。上述业务键机制可在此限制下明确关联字段，无法更改第三方读屏器看到的原生行结构。
