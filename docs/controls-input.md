# 输入与日期控件

从 `src/framework` 导入。可直接在演练页挂载 [InputControlsExample 和 DateControlsExample](../cases/controls-input.tsx)，独立窗口入口是 [controls-input-case.tsx](../cases/controls-input-case.tsx)。两个示例都有清空、拒绝修改、禁用和显示错误操作。

## 值与事件

传入 `value` 或 `pressed` 后由父级保管状态，回调中同步回填接受的值。不传时使用 `defaultValue` 或 `defaultPressed` 初始化一次。显式 `null` 不会恢复默认值。输入文字与验证码会清空，日期取消选择，滑块回到 `min`，时间回到 `min` 或午夜。后两种原生控件需要可编辑的数值。异步校验可先接收草稿，再在确认时提交。

```tsx
import { signal } from "nsh";
import { Slider, Progress } from "../src/framework";

export function UploadSteps() {
  const step = signal(2);
  return (
    <>
      <Slider accessibilityLabel="上传步骤" value={step()} min={0} max={8}
        onChange={(next) => { if (typeof next === "number") step.set(next); }} />
      <Progress label="上传进度" value={step()} max={8} />
    </>
  );
}
```

| 组件 | 接口与操作 |
| --- | --- |
| Toggle | `pressed`、`onPressedChange`、`label`、`icon`、`size`。空格或 Enter 反转状态，读屏值取原生按钮的 pressed。 |
| ToggleGroup | `options` 中每项有 `value`、`label`，可单独禁用。单选再次按下返回 null，`multiple` 返回数组。用 `onValueChange` 接收。Tab 进入工具栏，按 `orientation` 对应的方向键移动，跳过禁用项，空格确认。 |
| TextArea | 默认三行。支持 `rows`、`maxLength`、`readOnly`、`selectedRange`、`onPaste` 和组合输入事件。默认 Enter 换行，`submitBehavior="submit"` 时 Enter 提交，Shift+Enter 换行。粘贴、光标和输入法均由原生 Input 处理。 |
| OtpInput | 必填 `length`，可设 `groups`、`masked`、`validationType`。支持粘贴和退格。填满且父级接收后调用 `onComplete`。另开 `autoSubmit` 时在无错误状态下调用 `onSubmit`。宿主只公布一个输入框，建议用 `accessibilityLabel` 说明位数。 |
| Slider | `value` 可为数值或双端数组，支持 `min/max/step`、`marks`、`orientation`。方向键调整，Home/End 到达两端。`onChange` 报告请求，`onChangeEnd` 报告当时接受的值，双端可用 `startAccessibilityLabel` 区分起点。 |
| Progress | 按 `value / max` 更新原生进度和本地化标签，默认满量程 100，进度限制在 0–100%。`status="failed"` 使用错误色，`indeterminate` 时显示静态短条和加载文案，去除百分比。 |
| TimeField | `HH:mm` 或 `precision="second"` 对应的 `HH:mm:ss`，支持 `min/max` 和 `hourCycle`。左右键选段，上下键增减，数字逐段输入。单个数字的中间值可能暂时越界，例如输入 16 时先收到 01，保存时应校验完整时间。 |
| DatePicker | `open/onOpenChange` 单独控制浮层。支持 `placeholder`、`cleanable`、日期上下界及禁用规则。Escape 取消，清空按钮回传 null。 |
| Calendar | `value` 使用 ISO 日期或日期对。`selectRange` 时首击使用 `onChangeStart` 报告半选，结束才触发 `onChange`。Tab 依次经过上一页、月、年、下一页和日期。方向键移动，PageUp/PageDown 翻月，Home/End 到周首尾，Enter 或空格选择。 |

有输入值的字段支持 `disabled`、`invalid`、`errorMessage` 和 FormField 的关联属性。DatePicker 与 Calendar 共用 `min/max`（含边界）、`firstDayOfWeek`、`yearRange` 与 `disabledDate(iso)`。复杂规则由宿主异步查询并按日期缓存，规则改变时传入新的函数引用。范围选择校验端点，业务若禁止跨度中夹有禁选日，应在 `onChange` 中校验整个区间。

## 验证与限制

在仓库根目录运行 `nsh test tests/input-controls.test.tsx`，用 `--target windows` 或 `--target web` 切换后端。NSH 0.8.1 (98b97b1) 下，三端新增专项各 10/10，Headless 当次仓库全量 77/77。Windows 默认视图与日期弹窗截图、日志和 JUnit 放在本机 `output/verification/g1-*`。窗口实测有 Tokens 警告，仍能看到选中范围与禁选日期的颜色差异。

- Calendar 的月、年视图及焦点由宿主管理，当前没有 `view/onViewChange` 或整个日历的 disabled 接口。禁用时封装拦截指针、禁选全部日期并禁止变更回调，原生导航按钮可能仍可用键盘浏览。
- 方向轴在宿主创建时读取，运行中改轴需要重新挂载。[滑块拖动用例](../tests/slider.test.tsx)在 Headless、Windows 和 Web 中分别拖动区间两端，检查 20–50 → 20–70 → 30–70，再向上拖动垂直滑块，检查 5 → 8。每步核对文本、无障碍值和提交结果。驱动应选中 `role:adjustable[Upper]` 等手柄，直接拖控件容器在 Headless 下不会移动滑块。
- 回归覆盖中文上屏、换行、粘贴、键盘与受控状态，未做实机 IME 候选窗、读屏或多 DPI 认证。
