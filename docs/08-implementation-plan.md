# 第一阶段实施计划

## 实施目标

在不重写 Native Shell 原有能力的前提下，建立可复用的框架骨架，并用一个真实页面验证核心路径。

## P0：项目骨架

建议目录：

```text
src/
  framework/
    theme/
    primitives/
    controls/
    composites/
  stores/
  domain/
  pages/
docs/
cases/
bench/
```

约束：

- `framework` 不依赖具体页面或领域数据
- `domain` 不依赖 `nsh` 和 TSX
- `stores` 不包含像素布局
- `pages` 不直接操作原生宿主

验收：

- 新页面只组合 `framework + store + domain`
- 框架包不存在对 `pages/*` 的引用

## P1：Theme

实现：

- `ThemeTokens`
- `Density`
- `ThemeProvider`
- `useTheme()` 或对应上下文读取函数
- Light/Dark/High Contrast 主题表
- `I18nProvider` 和格式化 Context
- `PlatformProvider` 和 capability 检查
- `EnvironmentProvider` 组合入口

验收：

- 任一基础组件在三套主题下能切换，无页面级硬编码
- 任一业务页面不直接提供颜色、阴影和核心字号常量

## P2：基础组件

按顺序实现：

1. View/Text 原生封装
2. Separator/Spacer
3. Button
4. Badge
5. Tooltip
6. TextField
7. Checkbox
8. Switch
9. Select

每个组件交付：

- TypeScript Props
- 默认示例
- 受控 API
- 禁用状态
- 无障碍状态
- testID
- 暗色和浅色状态截图

## P3：页面骨架

实现：

- `AppShell`
- `Sidebar`
- `PageHeader`
- `Toolbar`
- `Panel`
- `KpiCard`

验收：

- 现有 Overview 页面可先完全使用新骨架
- 不新增与组件库重复的局部色值和尺寸常量

## P4：状态验证

必须验证：

- `batch()` 合并数据刷新和选择状态
- `computed()` 缓存表格派生值
- `resource()` 取消过期请求
- 长列表稳定 Key
- 卸载后订阅不残留

## P5：性能基线

建立基线：

- 首帧 commit
- 页面切换时间
- 长列表滚动帧
- 快速输入响应
- 排序和过滤耗时
- 暗色主题切换耗时

基线应作为测试结果保存，不只保留口头结论。

## P6：组件验收清单

每个组件合并前应确认：

- [ ] 使用受控 Props
- [ ] 支持 disabled
- [ ] 支持 loading（异步或状态型组件）
- [ ] 支持 invalid（表单组件）
- [ ] 支持键盘交互
- [ ] 支持无障碍 role 和状态
- [ ] 支持 Light/Dark/High Contrast
- [ ] 支持 Compact/Standard/Comfortable
- [ ] 有稳定 testID
- [ ] 无硬编码业务文案
- [ ] 无在 render 中发起副作用
- [ ] 无未清理的订阅或定时器
- [ ] 有文档示例和回归测试

详细工作周期、跨周期依赖、周内例行活动和退出标准见 [工作周期与任务拆分](./21-work-cycles.md)。

