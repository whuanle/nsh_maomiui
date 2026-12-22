# 测试与质量门禁

质量门禁分为组件单元、交互、无障碍、截图、性能和跨平台测试。

## 测试目录

建议目录：

```text
src/framework/<layer>/<component>/
  Component.tsx
  component.spec.ts
  component.types.test.ts
cases/<component>/
  default.tsx
  states.tsx
  dense.tsx
bench/<component>/
  README.md
  benchmark.ts
```

组件测试不得只验证快照。快照只能验证完整性和视觉回归，不能替代交互测试。

## 单元测试

每个组件至少验证：

- 默认值
-受控值和回调
- 禁用后回调不触发
- loading 和 invalid 显示语义
- 不受控默认值只初始化一次
- 派生状态不重复计算
- 资源取消和卸载清理

受控组件必须测试以下行为：

```text
props.value = A
onChange(B)
UI remains A until props.value becomes B
```

## 交互测试

使用 NSH `nsh/test` 能力，而不是在 JS 中模拟 native host。

每个组件按能力验证：

- pointer/click
- keyboard Tab 和 Escape
- Arrow/Home/End
- Enter/Space
- disabled 和 invalid
- open/close reason
- long press 或 drag（仅有时）
- IME composition（TextField、Combobox、Editor）
- 复制粘贴（输入和编辑组件）

Overlay 测试必须验证：

- 打开后焦点进入位置
- Tab 不逃逸到文档流外（Dialog 和 Modal）
- Escape 返回关闭原因
- 关闭后焦点返回锚点或替代入口
- 嵌套 overlay 不互相抢焦点

## 无障碍测试

每个组件至少验证：

- role
- label/hint/description
- checked/selected/pressed/expanded/busy/invalid
- disabled 不可焦点
- 错误文案与 accessibility described-by
- 高对比主题下边框和文字可见
- 屏幕阅读器反馈不重复读图标或容器

自动化只作为辅助，视觉和语义检查仍需人工确认。

## 截图测试

截图矩阵：

| 维度 | 覆盖 |
| --- | --- |
| 主题 | Light、Dark、High Contrast |
| 密度 | Compact、Standard、Comfortable |
| 状态 | Normal、Hover、Active、Focus、Focus-visible、Disabled、Selected、Checked、Invalid |
| 平台 | Windows 至少一次；有平台特性时补 macOS/Linux/Web |
| 尺寸 | small、medium、large |

截图必须固定缩放、字体、系统外观和时间；避免动态日期、随机值和异步数据影响像素结果。

## 组件验收门槛

新组件合并前必须满足：

- [ ] 使用 NSH 原生能力，无重复实现焦点、滚动或编辑逻辑
- [ ] Props 可推导受控语义
- [ ] 有状态机或明确为无状态展示组件
- [ ] 有 disabled；表单组件有 invalid
- [ ] 异步组件有 loading/error
- [ ] 有完整键盘和无障碍语义
- [ ] Light/Dark/High Contrast 有视觉结果
- [ ] 三密度或兼容性说明完整
- [ ] render 不产生副作用
- [ ] mount/unmount 资源可释放
- [ ] 稳定 key 和虚拟化要求明确
- [ ] 有最小示例和规格文档
- [ ] 有回归测试
- [ ] 未引入硬编码业务文案或主题色

## 性能测试

- 组件必须提供最小基准；复杂组件提供大数据基准。
- 基准记录设备、OS、DPI、DPI 缩放、后端、NSH 版本和提交版本。
- 快速连续更新必须验证 batch 效果。
- 长列表滚动必须验证行复用和帧稳定性。
- 切换主题必须验证无逐组件异步副作用。
- 资源刷新必须验证旧请求不覆盖新请求。

