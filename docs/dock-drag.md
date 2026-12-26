# DockArea 拖拽回归

[专项测试](../tests/dock-drag.test.tsx)在[稿件工作区](../cases/dock-area-case.tsx)使用 `app.drag` 操作分栏手柄和标签。窗口请求尺寸为 920 × 540，拖放目标根据 `app.layout` 读到的实际位置计算。

## 拖动分栏并恢复

1. 点击“左右对照”，记录标题输入框的宽度和预览文字的横坐标。
2. 把“调整稿件分栏”手柄向右拖 110 个逻辑点。输入框左边缘保持不变，宽度和预览横坐标均应增加 110 个逻辑点。考虑宿主指针坐标取整，允许偏差 2 个逻辑点。
3. 保存布局，输入标题 `Later`，再点击“默认布局”。手柄消失，输入框变宽。
4. 点击“恢复布局”。手柄重新出现，输入框宽度和预览横坐标须与拖动后的实测值完全一致。输入框和预览均保留保存布局后输入的 `Later`。

## 拖动标签拆分与合并

在默认标签布局输入 `Atlas`，把“预览”从标签栏拖到编辑区右侧边缘。此时会出现两个标签栏和一个分栏手柄，输入框变窄，显示 `标题 · Atlas` 的预览位于输入框右侧。

再将“预览”水平拖回左栏标签栏中部。标签栏应只剩一个，手柄消失，预览保持选中。切回“编辑”后，输入框恢复原宽度，内容仍为 `Atlas`。这一用例全程通过拖放改变分组。

## 复测

```powershell
nsh check
nsh test tests/dock-drag.test.tsx
nsh test tests/dock-drag.test.tsx --target windows
nsh test tests/dock-drag.test.tsx --target web
```

使用 NSH 0.8.1（`98b97b1`）验证，类型检查通过，Headless、Windows 和 Web 各通过 2/2 项，无跳过。本机日志和 JUnit 报告在 `output/verification/dock-drag/`。Windows 和 Web 均提示忽略不支持的 `Tokens`，本次未验证主题视觉效果。

布局快照只在当前窗口内有效。测试未覆盖跨窗口拖放、重启恢复、跨版本布局迁移或键盘移动。
