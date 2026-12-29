# 界面检查与自动化第一阶段实施计划

> **执行说明**　按任务逐项勾选。进入实现阶段时可使用 superpowers:subagent-driven-development 或 superpowers:executing-plans。本文限定第一批证据与回归规格，后续产品阶段见[总规划](../../29-devtools-and-automation.md)与[客户端验收](../../30-agent-automation.md)。

**目标**　让维护者能在独立消费项目、工作台和打包产物中重放同一个问题，判断缺陷出在 Maomi、NSH 还是外部客户端，并能证明修复没有退化。

**架构**　测试只依赖可公开观察的行为。把应用内断言、系统外部观察和业务真值分别保存。先证明失败，再判断是否需要修改框架或提交宿主复现。此阶段不增加正式包入口。

**技术栈**　NSH 0.11.1、TSX、PowerShell 7.2+、Windows UIA、Playwright、Node.js。

---

### 编写计划时的预检

已把下文三个 TSX 片段提取到忽略目录，调整相对导入后通过本地 TypeScript 检查。无头工作台的导航测试通过，排序名称为空，订单号和状态在两条语义行。最小表格夹具实测如下。单元格“失败”表示包含 K02 的语义行里找不到“完成”。

| NSH 测试目标 | Maomi 普通列 | Maomi 固定列 | 原生普通列 | 原生固定列 |
| --- | --- | --- | --- | --- |
| Headless | 通过 | 失败 | 通过 | 失败 |
| Windows | 通过 | 失败 | 通过 | 失败 |
| Web | 通过 | 失败 | 通过 | 失败 |

以上是临时预检，未向主测试集提交失败项。下面的勾选项用于后续正式接入和修复验收。

## 改动地图

**本轮实施记录**　工作台、最小表格、百万行换绑和独立消费应用已接入。见[当前验收矩阵](../../27-verification-matrix.md)。下文为原始测试设计，保留原生行断言作为宿主缺陷的判据。落地时把原生复现独立放在 `cases/native-grid-semantics.tsx`，框架用例验证单元格业务身份及拒绝歧义。框架用例通过不表示原生拆行已修复。

| 文件 | 角色 |
| --- | --- |
| 新建 `tests/inspection-contract.test.tsx` | 工作台跨宿主的核心语义断言 |
| 新建 `tests/inspection-grid.fixture.tsx` 和 `tests/inspection-grid.test.tsx` | 对照 NSH 与 Maomi，隔离固定列、排序与错误关联 |
| 复用 `scripts/read-window.ps1`、`scripts/check-windows-automation.ps1` | 开发宿主的外部观测。保留既有单结果冒烟流程 |
| 复用 `bench/data-table/scroll.test.tsx`、`tests/window-manager.test.tsx`、`tests/diagnostics.test.tsx` | 记录压力、生命周期及隐私基线 |
| 更新 `docs/27-verification-matrix.md` | 逐平台列版本、成功路径、失败路径、证据与责任边界 |

## 任务 1　建立可反驳的订单断言

- [ ] 运行 `nsh --version`、`git rev-parse HEAD` 和 `git status --short`。记录依赖锁、操作系统、显示缩放与语言。工作树已有变更时，标注工作树版本，不能将结果归给未包含变更的提交。
- [ ] 新建 `tests/inspection-contract.test.tsx`，用以下完整测试区分“能导航”“能辨认排序按钮”“能证明同一行”。

```tsx
import { expect, open, test } from "nsh/test";

async function openOrders() {
  const app = await open("../App.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.waitFor("id:nav-orders");
  expect(app.count("role:tab[订单]")).toBe(1);
  await app.press("id:nav-orders");
  await app.waitFor("role:cell[ORD-2026-1039]");
  return app;
}

test("navigation and search have semantic targets", async () => {
  const app = await openOrders();
  expect(app.accessibility("id:nav-orders")?.selected).toBe(true);
  expect(app.accessibility("id:orders-search")?.name).toBe("搜索");
  expect(app.count("role:combobox[状态]")).toBe(1);
});

test("a sort action identifies its column", async () => {
  const app = await openOrders();
  expect(app.accessibility("id:sort:id")?.name).toContain("订单");
});

test("the order and status belong to the same logical row", async () => {
  const app = await openOrders();
  const grid = app.accessibility("id:orders-data-table");
  const rows = (grid?.children ?? []).filter(node => node.role === "row")
    .map(row => row.children.filter(c => c.role === "cell").map(c => c.name));
  for (const [id, status] of [["ORD-2026-1039", "已取消"], ["ORD-2026-1042", "处理中"]]) {
    const matched = rows.filter(cells => cells.includes(id));
    expect(matched).toHaveLength(1);
    expect(matched[0]).toContain(status);
  }
});
```

- [ ] 分别执行以下命令。预期导航通过，当前无头树的排序名称和同一行断言失败。任一宿主表现不同，直接记录其结果。

```powershell
nsh test tests/inspection-contract.test.tsx
nsh test tests/inspection-contract.test.tsx --target windows
nsh test tests/inspection-contract.test.tsx --target web
```

- [ ] 保存失败断言和最小树片段。将 1039 的期望改为“处理中”，确认错误答案不能通过，再还原。只有正例通过且负例失败才可合入主测试集。若宿主未修，在独立验证分支保留失败复现和阻断状态。

## 任务 2　找到冻结列断点

- [ ] 新建 `tests/inspection-grid.fixture.tsx`。每次仅挂载一个表格，排除相同内部 ID 互相影响。

```tsx
import { mount, signal, View } from "nsh";
import { DataTable as NativeTable } from "nsh/base";
import { Button, DataTable } from "../src/framework";

function Sample() {
  const native = signal(false);
  const fixed = signal(false);
  const columns = () => [
    { key: "id", title: "编号", width: 150, fixed: fixed() },
    { key: "state", title: "状态", width: 160 },
  ];
  const rows = [["K01", "草稿"], ["K02", "完成"]];
  return <View style={{ flex: 1 }}>
    <Button testID="native" label="切换实现" onPress={() => native.set(!native())} />
    <Button testID="fixed" label="切换固定列" onPress={() => fixed.set(!fixed())} />
    {native()
      ? <NativeTable testID="grid" columns={columns()} data={rows} style={{ height: 240 }} />
      : <DataTable testID="grid" columns={columns()} rows={rows} style={{ height: 240 }} />}
  </View>;
}
mount(Sample);
```

- [ ] 新建 `tests/inspection-grid.test.tsx`。两种实现分别跑固定和非固定列。

```tsx
import { expect, open, test } from "nsh/test";
for (const native of [false, true]) {
  for (const fixed of [false, true]) {
    test("row identity native=" + native + " fixed=" + fixed, async () => {
      const app = await open("./inspection-grid.fixture.tsx", { width: 720, height: 480 });
      if (native) await app.press("id:native");
      if (fixed) await app.press("id:fixed");
      await app.waitFor("role:cell[K02]");
      const matches = app.accessibility("id:grid")?.children.filter(row =>
        row.role === "row" && row.children.some(c => c.name === "K02")) ?? [];
      expect(matches).toHaveLength(1);
      const names = matches[0].children.map(c => c.name);
      expect(names).toContain("完成");
      expect(names.includes("草稿")).toBe(false);
    });
  }
}
```

- [ ] 运行 `nsh check` 与 `nsh test tests/inspection-grid.test.tsx`。两种实现仅在固定列上失败时，给 NSH 准备不含 Maomi 依赖的复现。仅 Maomi 失败时，检查 `src/framework/ui/composites/composites.tsx` 的列和行透传。两者均通过时继续缩小工作台的虚拟化、选择和排序配置。
- [ ] 在测试分支暂时交换两条数据的状态，确认“完成”不会从其他行被错误借用，随后还原。禁止按视觉位置合并或另加可聚焦的隐藏表格。

## 任务 3　独立观测与发布包

- [ ] 执行 `pwsh -NoProfile -File scripts/check-windows-automation.ps1`。成功只说明 Windows 开发宿主的单结果流通过。
- [ ] 在隔离测试账户打包 `nsh package App.tsx --target windows --out output/verification/inspection/windows` 和 `nsh package App.tsx --target web --out output/verification/inspection/web`。记录是否回退预构建 runner。使用与公开发布相同的启动方式。
- [ ] Windows 使用 `scripts/read-window.ps1 -ProcessId $appId -AutomationId orders-data-table -IncludeNames`，其中 `$appId` 为本次测试启动进程的 ID。先读多行，再筛到一行。通过 parent 引用核对单号和状态的共同逻辑行，不能只检查它们是否都出现在表格里。
- [ ] Web 用 Playwright 的 `getByRole("tab", {name:"订单", exact:true})` 进入页面。在 `grid` 下查询 `getByRole("row", {name:/ORD-2026-1039/}).filter({hasText:"已取消"})`，预期计数为 1，反例“处理中”为 0。对排序后、窄窗口和英文重复验收。
- [ ] 从仓库根目录运行 `./scripts/verify-package.ps1 -Targets headless,windows,web`，由脚本组装独立消费项目并把 `consumer.spec.tsx` 复制为测试入口。单独检查基本控件无需引入调试包，正式包中无测试入口。自定义 runner、签名安装与未验证平台单独标注。

## 任务 4　确定下一阶段可交付范围

- [ ] 运行 `nsh test tests/window-manager.test.tsx tests/diagnostics.test.tsx tests/commands-focus.test.tsx`。记录清理、重入和错误隔离的现有保障。
- [ ] 执行 `nsh test bench/data-table/scroll.test.tsx --target windows --fps -v`。原生与框架都要到达第 100000 行并返回首行。此时仅保存未连接基线。
- [ ] 在 `docs/27-verification-matrix.md` 增加能力行，每项使用“已验证、失败、不可用、未测”之一。记录真实命中路径、组件源码位置、提交身份、系统节点映射四项各自的证据。没有关联接口时按总规划降级。
- [ ] 复审 `git diff --check` 和变更清单。按“可复现测试、所属层修复、发布证据”分别组织提交，只纳入本任务文件。宿主缺陷未解决时，该能力保持失败，不以跳过用例换取通过。

首批结束后，按已证明的能力分别细化实时工作台、受限操作协议与各平台适配。三者共用相同的逻辑行、窗口代次和拒绝条件，避免把尚未验证的宿主能力写成公开 API。
