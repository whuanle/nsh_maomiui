# 生命周期、资源清理与性能规范

本规范约束组件和页面如何随 mount、update、unmount、route change 和异步任务变化。

## 生命周期顺序

### 创建

1. 创建最小 Store 和本地初始化状态。
2. 创建派生 computed。
3. 创建 resource，但不在 render 中启动副作用。
4. 挂载 View 和原生 Host。
5. 注册组件只在 mount 后需要的监听器。

### 更新

1. Store 接收事件并通过 `batch()` 合并连续写入。
2. computed 推导只读派生值。
3. View 从 Store 读取，不直接修改 Store。
4. 原生 Host 收到最小属性变化。

### 销毁

1. 取消未完成请求。
2. 停止定时器、animation frame 和轮询。
3. 取消原生或平台监听。
4. 清除页面级 store订阅。
5. 释放资源引用、缓存和 Ref。

NSH 组件监听器若注册在组件渲染期间，宿主负责随组件销毁清理；框架仍不得依赖宿主之外的全局监听泄漏。

## 资源所有权

| 资源 | 创建者 | 所有者 | 卸载行为 |
| --- | --- | --- | --- |
| `resource` | 页面 Store 或 domain loader | 页面 Store | source 失效取消、owner 销毁取消 |
| WindowRef | Window/平台宿主 | Window Store | 关闭窗口并取消事件监听 |
| WebViewRef | 页面或复合组件 | 页面 Store | 销毁页面时释放页面 |
| TerminalRef | Terminal 面板 | 面板 Store | 关闭面板时停止或释放进程引用 |
| EditorRef | 编辑页面 | 编辑 Store | 保存或取消草稿后释放 |
| 原生监听 | 平台模块 | Store/disposer | disposer 逐项取消 |
| 计时器 | Toast/轮询/防抖 | 对应组件或 Store | 取消并清除引用 |

禁止在组件 render 中创建 AudioPlayer、定时器、WebSocket、Observer、Timer、Window 或其他持久资源。

## 异步规范

所有异步资源遵循：

- `resource.source` 反映触发源，不是每次文本输入都手写 fetch。
- 请求开始时保留旧数据，提供 refreshing 状态。
- 新请求覆盖旧请求，旧请求结果不得覆盖新请求。
- 网络错误只由 Store 或 resource 暴露，组件不自行写缓存错误值。
- 乐观更新必须保存 rollback 快照，失败时恢复并提示。
- 请求成功后检查组件是否仍挂载。
- 不持久化未序列化的 JSX、Ref 或平台对象。

## Render 性能约束

组件不得：

- 在 render 中排序大数组
- 在 render 中聚合图表或表格数据
- 在 render 中发起网络请求
- 在 render 中注册监听器
- 在 render 中修改其他 Signal
- 依赖对象引用作为不稳定 key
- 使用数组 index 作为持久行身份

派生数据放入 `computed`：

```ts
const visibleRows = computed(() => filterAndSort(rows(), query(), sort()))
const selectedRows = computed(() => visibleRows().filter(row => selection().has(row.id)))
```

状态合并使用 `batch()`：

```ts
batch(() => {
  rows.set(nextRows)
  sort.set(nextSort)
  selection.set(newSelection)
})
```

## 列表与虚拟化

所有长列表必须：

- 程序生成稳定 key
- key 在排序、过滤和分页后保持稳定
- 行组件复用或复用等价原生渲染对象
- 区分 selection 和 activation
- 固定行高度或明确声明可变行测量策略
- 避免在每行生成闭包和样式对象
- 只暴露可见窗口的派生数据给渲染器

DataTable 应使用原生虚拟化能力，不在 TSX 中手写行回收。

## 性能指标

指标应记录在 `bench/`，带有机器、分辨率、渲染后端、版本和数据规模。

| 指标 | 基线目标 | 说明 |
| --- | ---: | --- |
| 首帧提交 | 低于 16 ms 的目标帧外工作不超过 1 帧 | 首次渲染到可交互 |
| 页面切换 | < 100 ms 或明确显示骨架 | 不等待网络但等待视图切换 |
| 快速输入响应 | < 16 ms 至视觉反馈 | 需要排除远程搜索等待 |
| 10 万行排序 | 独立记录，不做硬性第一版承诺 | 目标是线性增长可复现 |
| 表格滚动 | 稳定 60 FPS 时不触发固定行重建 | 测量平均帧和 99 分位 |
| Dialog open | < 120 ms 到首帧可交互 | 包含原生状态和焦点 |
| Theme switch | < 16 ms 到可观察完成的下一帧 | 不允许逐组件异步切换 |
| Resource refresh | 旧值保留，refreshing 状态立即可见 | 不闪回 unresolved |

性能目标是框架硬门槛与基准数据分开的：合并门槛由回归测试决定，基准值随硬件和 NSH 后端记录，不伪造跨平台结论。

