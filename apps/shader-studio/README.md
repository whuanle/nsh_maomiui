# Maomi Prism

用 [maomi-ui-shader](../../src/extensions/shader) 和 Maomi UI 制作山湖风景壁纸。天空、日轮、山脊、树林、帆船和水面都由程序生成。无需素材包或联网。在仓库根目录用 NSH 0.11.1 运行。

```sh
nsh run apps/shader-studio
```

## 从画布到壁纸

1. 在画布下方选择一套风景预设，再试试横屏、方形或手机竖屏。切换预设会套用它的构图和颜色，保留当前画幅。
2. 点击天空调整日轮，或用右侧滑块设置位置与半径。点「换一座山」生成另一组轮廓，调整山势起伏，开关星光和帆船。可用 ⌘/Ctrl + Z 撤销，⌘/Ctrl + Shift + Z 重做。「重置」回到最初的暮光湾画面。
3. 点击「导出 SVG」或按 ⌘/Ctrl + S，通过系统文件框选择位置。导出为不含脚本、外部资源或动画的矢量文件，尺寸分别为 2560 × 1440、1920 × 1920、1440 × 2560。关闭程序前请保存想保留的作品，调整历史只留在内存中。

## 渲染与接入

[scene.ts](scene.ts) 提供色卡、WGSL 源码、参数和 SVG 路径。[Preview.tsx](Preview.tsx) 将着色器绘制的天空与水面放在山林矢量图层下面。关闭「实时光影」可以查看静态导出效果，光晕和波纹细节会有差异。Web、缺少着色器支持、原生管线报错或 3 秒内没有首帧时，应用切换到 SVG。若宿主支持，可再次打开着色器重试。水面动画只在主动开启后运行，最高 24 帧每秒。系统减弱动效、后台与最小化时暂停。

「组件代码」显示当前画面的 TSX 和 WGSL。预览省略两段较长的 SVG 字符串。点击「复制完整 TSX」会一并复制矢量图层与静态回退图。将代码保存为 `PrismLandscape.tsx`，在已配置 [主题](theme.json)、`maomi-ui` 和 `maomi-ui-shader` 的 NSH 工程里挂载 `<PrismLandscape />`。父容器需提供宽度，高度按选定画幅计算。组件按当前宿主选择渲染方式，也可以直接使用导出的 SVG。

## 验证

以下脚本覆盖切换预设、竖屏构图、定位日轮、撤销重做、调整图层、代码随参数更新、静态预览与重置。它不操作系统剪贴板或保存对话框。

```sh
cd apps/shader-studio
nsh check
nsh test App.tsx < smoke.steps
nsh test --target macos --headless App.tsx < smoke.steps
```
