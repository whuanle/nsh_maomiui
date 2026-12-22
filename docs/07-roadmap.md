# 实施路线图

## 阶段 0：架构冻结

交付：

- 目录和包结构约定
- `signal/computed/batch/resource/context` 使用规范
- 主题、密度、locale、direction 和 platform Context 约定
- Overlay、Portal、Dialog、Window 和跨窗口通信边界
- 受控组件 API 模板
- 主题和密度 Token 模型
- 测试与验收清单

完成标准：

- 无歧义地判断一个状态应放在哪里
- 无歧义地判断一个组件应属于哪一层
- 新组件可以在不参考任意页面实现的情况下新增

## 阶段 1：Foundation

组件：

- Text
- Icon
- Separator
- Button
- Badge
- Tooltip
- TextField
- Checkbox
- Switch
- Select

交付：

- 语义 Color/Type/Spacing Token
- Light/Dark/High Contrast 基线
- Compact/Standard/Comfortable 密度基线
- `ThemeContext`、`I18nContext`、`PlatformContext` 基线
- 组件文案不内置；多语言、复数、日期、数字和 RTL 接口冻结
- 键盘和无障碍基线

## 阶段 2：Composite

组件：

- Tabs
- Toolbar
- Menu
- Popover
- Dialog
- Toast
- SearchBox
- FilterBar
- FormField
- Form

交付：

- Overlay 焦点管理
- Escape 关闭规则
- 表单校验和提交模型
- 异步确认与取消规则

## 阶段 3：Data Surface

组件：

- DataTable
- Tree
- Pagination
- List
- EmptyState
- Skeleton
- SplitView
- Inspector

交付：

- 稳定 Key
- 虚拟化
- 排序、筛选和选择
- 行选择与行激活分离
- 长列表性能基准

## 阶段 4：OpsBoard 复刻

将现有 OpsBoard 页面骨架迁移到新组件库：

- Overview
- Orders
- Analytics
- Showcase
- Performance
- Settings

交付：

- 页面统一导航结构
- 统一 PageShell 和 PageHeader
- 统一主题切换
- 统一数据表和筛选交互
- 组件演示页

## 阶段 5：生态化

交付：

- 组件文档和实时示例
- Playground
- Template
- Icon 规范
- AI 和第三方组件接入指南
- 稳定的 package/export 结构

详细工作周期、任务拆分、依赖和退出标准见 [工作周期与任务拆分](./21-work-cycles.md)。

