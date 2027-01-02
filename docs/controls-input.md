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
| TextField | `placeholderColor` 默认使用主题的 muted-foreground。在固定底色的自定义输入框中可单独设置提示文字颜色，示例见[浏览器新标签页](../apps/webview-studio/Home.tsx)。 |
| TextField | 输入 JSON 等结构化文本时，可设置 `autoCorrect={false}` 和 `autoCapitalize="none"`，避免系统替换引号或自动大写。示例见[主题设计器的导入框](../apps/theme-studio/theme-studio.tsx)。 |
| Toggle | `pressed`、`onPressedChange`、`label`、`icon`、`size`。空格或 Enter 反转状态，读屏值取原生按钮的 pressed。 |
| ToggleGroup | `options` 中每项有 `value`、`label`，可单独禁用。单选再次按下返回 null，`multiple` 返回数组。用 `onValueChange` 接收。Tab 进入工具栏，按 `orientation` 对应的方向键移动，跳过禁用项，空格确认。 |
| TextArea | 默认三行。支持 `rows`、`maxLength`、`readOnly`、`selectedRange`、`onPaste` 和组合输入事件。默认 Enter 换行，`submitBehavior="submit"` 时 Enter 提交，Shift+Enter 换行。粘贴、光标和输入法均由原生 Input 处理。 |
| OtpInput | 必填 `length`，可设 `groups`、`masked`、`validationType`。支持粘贴和退格。填满且父级接收后调用 `onComplete`。另开 `autoSubmit` 时在无错误状态下调用 `onSubmit`。宿主只公布一个输入框，建议用 `accessibilityLabel` 说明位数。 |
| Slider | `value` 可为数值或双端数组，支持 `min/max/step`、`marks`、`orientation`。方向键调整，Home/End 到达两端。`onChange` 报告请求，按住键连续调整时，松键或失焦后 `onChangeEnd` 报告最终接受的值。双端可用 `startAccessibilityLabel` 区分起点。 |
| Progress | 按 `value / max` 更新原生进度和本地化标签，默认满量程 100，进度限制在 0–100%。`status="failed"` 使用错误色，`indeterminate` 时显示静态短条和加载文案，去除百分比。 |
| TimeField | `HH:mm` 或 `precision="second"` 对应的 `HH:mm:ss`，支持 `min/max` 和 `hourCycle`。左右键选段，上下键增减，数字逐段输入。单个数字的中间值可能暂时越界，例如输入 16 时先收到 01，保存时应校验完整时间。 |
| DatePicker | `open/onOpenChange` 单独控制浮层。支持 `placeholder`、`cleanable`、日期上下界及禁用规则。Escape 取消，清空按钮回传 null。 |
| Calendar | `value` 使用 ISO 日期或日期对。`selectRange` 时首击使用 `onChangeStart` 报告半选，结束才触发 `onChange`。Tab 依次经过上一页、月、年、下一页和日期。方向键移动，PageUp/PageDown 翻月，Home/End 到周首尾，Enter 或空格选择。 |

自动检查和数据收集见[表单校验与告警](./form-validation.md)。有输入值的字段支持 `disabled`、`invalid`、`errorMessage` 和 FormField 的关联属性。DatePicker 与 Calendar 共用 `min/max`（含边界）、`firstDayOfWeek`、`yearRange` 与 `disabledDate(iso)`。复杂规则由宿主异步查询并按日期缓存，规则改变时传入新的函数引用。范围选择校验端点，业务若禁止跨度中夹有禁选日，应在 `onChange` 中校验整个区间。

## FileUpload 文件选择与上传

只选文件时用 `<FileUpload onChange={files => attachments.set(files)} />`，其中 `attachments` 是 `signal<File[]>([])`。单选会替换原文件，多选会追加。传入 `value={attachments()}` 后，可从表单外部清空列表。取消或选到不合规文件时保留原值。

```tsx
import { FileUpload } from "maomi-ui";

export function Attachments(props: { endpoint: string }) {
  return (
    <FileUpload drag pastable listType="picture" multiple maxFiles={3} maxSize={5 * 1024 * 1024}
      accept={["pdf", "png", "jpg", "jpeg"]}
      compress={{ maxDimension: 1280, quality: 0.8, maxBytes: 512 * 1024 }}
      onUpload={async (files, { signal }) => {
        const body = new FormData();
        for (const file of files) body.append("files", file);
        const response = await fetch(props.endpoint, { method: "POST", body, signal });
        if (!response.ok) throw new Error("HTTP " + response.status);
      }} />
  );
}
```

传入 `onUpload` 才会显示“开始上传”。提交时锁定列表，失败后保留文件供重试。`maxSize` 以字节为单位，`accept` 按扩展名匹配。服务端还需验证文件内容和大小。若应用在 `nsh.json` 声明了 `capabilities`，请在其中加入 `"picker": true`，并允许访问实际上传地址。运行 `nsh test tests/file-upload.test.tsx` 检查选取、校验和重试。

| 使用场景 | 配置与行为 |
| --- | --- |
| 混合附件 | 默认显示图片缩略图，解码失败或其他文件显示对应的类型图标。`previewMode="icon"` 跳过图片解码，`"none"` 隐藏图标。通过 `getFileKind(file)` 获取分类，或用 `renderIcon(file, kind, size)` 自定义图标，返回 null 则沿用内置图标 |
| 图片与头像 | `listType` 支持 `text`、`picture`、`picture-card` 和 `picture-circle`。设置 `onPreview` 显示预览按钮，`showList={false}` 可自行绘制头像 |
| 长文件名 | 内置列表和卡片用单行显示文件名，空间不足时省略中间部分。将鼠标悬停在文件名上可查看全名，上传时仍使用完整文件名 |
| 拖放和粘贴 | `drag` 接收 Web 拖放文件，`pastable` 允许粘贴截图。原生宿主仅提供本地 URI 时，通过 `resolveFiles` 返回文件，或使用系统选择按钮 |
| 入列前校验 | `beforeUpload` 对每个文件返回 true、false 或新的 File，支持异步读取和转换，转换后会再次校验 |
| 列表操作 | `onRemove` 返回 false 阻止删除。`renderItem` 接收 file、kind、index、disabled、thumbnail 和 remove，自定义排序时调用 `item.thumbnail()` 复用默认预览 |
| 自动上传 | `autoUpload` 配合 `onUpload` 自动提交新增文件，保留失败文件供重试。初始值和外部写入不会自动发送 |
| 取消与进度 | 将 `signal` 传入请求。分片上传时调用 `reportProgress(已完成字节 / 总字节 * 100)`，可用 `progress={{ variant: "steps", steps: 10 }}` 显示分段进度 |

### 上传前压缩图片

`compress` 默认关闭。设为 `true` 时，静态 JPEG 和 PNG 保留原格式，最长边限制为 1600 像素，小图保持原尺寸，JPEG 质量为 0.8。PNG 保留透明通道。原图已满足限制、无需裁剪或转换且重编码更大时，返回原文件。SVG、动图和其他附件原样通过。

选择、拖放和粘贴共用同一流程。先用 `maxSize` 和 `accept` 检查输入，再执行 `beforeUpload` 和压缩，最后复查文件大小及扩展名。示例允许选择最大 5 MiB 的文件，并把静态图片限制在 512 KiB 内。预览、`onChange` 和 `onUpload` 都使用处理后的文件。自动上传失败后重试会复用该文件。

单独生成缩略图时，可以直接调用 `compressImage(file, options, signal?)`。以下代码从至少 280 × 260 像素的图片中截取正方形，再生成最长边 120 像素的 JPEG。

```ts
import { compressImage } from "maomi-ui";

export function thumbnail(file: File, signal?: AbortSignal) {
  return compressImage(file, {
    crop: { x: 40, y: 20, width: 240, height: 240 },
    maxDimension: 120, format: "jpeg", quality: 0.75, maxBytes: 32 * 1024,
  }, signal);
}
```

`crop` 使用原图像素坐标，矩形必须在图内。`quality` 取 0 到 1，仅作用于 JPEG。指定 `format: "jpeg"` 会把透明部分填白，并在转换时把后缀改为 `.jpg`。设置 `accept` 时应同时允许输入和输出后缀。`maxBytes` 超限时会从原图重新缩小，缩至 1 像素仍超限则抛出异常。组件通过 `onError` 报告失败，继续处理同批其他文件。压缩需要宿主支持离屏画布，可在 Windows 或 Web 运行 `nsh test tests/image-compression.test.tsx --target windows`，将目标换为 `web` 可验证浏览器渲染。

## 验证与限制

在仓库根目录运行 `nsh test tests/input-controls.test.tsx`，用 `--target windows` 或 `--target web` 切换后端。NSH 0.8.1 (98b97b1) 下，三端新增专项各 10/10，Headless 当次仓库全量 77/77。Windows 默认视图与日期弹窗截图、日志和 JUnit 放在本机 `output/verification/g1-*`。窗口实测有 Tokens 警告，仍能看到选中范围与禁选日期的颜色差异。

- Calendar 的月、年视图及焦点由宿主管理，当前没有 `view/onViewChange` 或整个日历的 disabled 接口。禁用时封装拦截指针、禁选全部日期并禁止变更回调，原生导航按钮可能仍可用键盘浏览。
- 方向轴在宿主创建时读取，运行中改轴需要重新挂载。[滑块拖动用例](../tests/slider.test.tsx)在 Headless、Windows 和 Web 中分别拖动区间两端，检查 20–50 → 20–70 → 30–70，再向上拖动垂直滑块，检查 5 → 8。每步核对文本、无障碍值和提交结果。驱动应选中 `role:adjustable[Upper]` 等手柄，直接拖控件容器在 Headless 下不会移动滑块。
- 回归覆盖中文上屏、换行、粘贴、键盘与受控状态，未做实机 IME 候选窗、读屏或多 DPI 认证。
