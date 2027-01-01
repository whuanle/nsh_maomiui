# Gallery 交互示例

独立 Gallery 中按组件名查找各自的案例，例如 `Carousel`、`ColorPicker` 或 `NavStack`。下文的状态卡片和桌面阅读器是综合示例，分别可在工作台「组件演练」的「实验 · 调色与轮播」和「原生导航与窗口」中打开。

在仓库根目录运行以下命令。每个独立入口只引用同名的示例模块。复制到另一个 NSH 工程时，保留两个 TSX 文件的相对路径，使用工程的主题令牌并安装 `maomi-ui`。这两个示例均使用包的公开入口，断网也能操作。

```sh
nsh run cases/experimental-gallery-case.tsx
nsh run cases/native-gallery-case.tsx
```

## 状态卡片

`cases/experimental-gallery.tsx` 导出 `ExperimentalGallery`。在 `lab-carousel` 用翻页键、数字分页或拖动选择卡片。每张卡片独立保存颜色和表情。点击预设色，或在调色板中拖动饱和度、明度、色相和透明度，亦可提交十六进制色值。锁定颜色可检查禁用态。屏幕取色由宿主提供，仅在 macOS 和支持 EyeDropper 的浏览器启用。

`lab-dock` 支持拖动分隔线、合并标签、分栏和重置。容器宽度不足 590 点时自动合并。打开表情库，搜索 cat，选择表情后查看 `lab-value`。表情来自 `maomi-ui/emoji`，调色板、停靠区和整套轮播来自 `maomi-ui/experimental`。

## 桌面阅读器

`cases/native-gallery.tsx` 导出 `NativeGallery`，平台控件由 `maomi-ui/platform` 提供。在 `native-stack` 滚动章节，`native-scrollbar`、进度百分比和顶部、末尾按钮连接同一个列表。选择章节、添加书签、打开书签页并返回。移除最后一个书签可以查看空状态。

桌面宿主可以从 `native-host` 点击独立打开，拖动新窗口的 `native-title` 标题栏，切换章节，再关闭窗口。页内阅读器保留书签和章节。离开整个页面会销毁该页的窗口管理器及独立窗口。没有原生窗口的宿主保留嵌入阅读器。

`native-menu` 在 Windows 和 Linux 显示内嵌菜单栏。独立示例在应用入口注册菜单，嵌入时沿用所属应用的菜单。macOS 使用系统菜单栏。桌面宿主另有操作菜单，可直接切换当前章节的书签。

## 验收

```sh
nsh check
node scripts/check-layers.mjs
nsh test tests/gallery-samples.test.tsx
nsh test --target macos --headless tests/gallery-samples.test.tsx
```

无头引擎和 macOS 隐藏窗口测试均覆盖换色、表情、轮播、窄窗口、书签、导航、滚动条及页面卸载。支持独立窗口时还验证关闭后回嵌、离开页面销毁窗口和再次使用相同窗口 ID。系统取色面板需要人工操作。模拟 Windows 的无头引擎不能证明 Windows 原生菜单的行为。

## 山色实验室

安装 `maomi-ui` 和 `maomi-ui-shader`，复制 `cases/shader-gallery-case.tsx` 和 `cases/shader-gallery.tsx`。WGSL 和画布绘制函数均在示例中，无图片或网络依赖。

```sh
nsh run cases/shader-gallery-case.tsx
nsh test tests/shader-gallery.test.tsx
nsh test --target macos --headless tests/shader-gallery.test.tsx
```

| 公开组件 | 操作 | 检查位置 |
| --- | --- | --- |
| Shader | 调整日轮位置，开启或关闭每秒 24 帧的山脊移动 | shader-fill、shader-altitude、shader-motion |
| ShaderEffect | 切换画面灰度，观察场景之外的颜色 | shader-effect、shader-gray |
| ShaderTransition | 切换晚霞、海风、暮紫，查看斜向过渡 | shader-transition、shader-scene-0 到 2 |
| ScreenEffect | 开启整窗效果，整个窗口适度降低饱和度 | shader-screen、shader-note |
| ScreenTransition | 开启整窗效果后再切换场景，窗口一起过渡 | shader-screen、shader-scene-1 |

整窗效果默认关闭，仅在勾选且渲染器可用时挂载，退出页面自动释放。点击 Canvas 可以切换到静态预览。浏览器、着色器不可用、编译错误或等待三秒仍无首帧时自动使用同一组颜色和山脊曲线绘制画布。静态模式仍可调整日轮位置与切换场景，无法使用的开关会禁用。重置可重新尝试 GPU 渲染。

macOS AppKit 隐藏窗口已检查首帧、灰度、整窗、场景变化和静态预览。无头模拟引擎未回调首帧，在三秒后自动降级。Windows 真实 GPU 渲染待实测。
