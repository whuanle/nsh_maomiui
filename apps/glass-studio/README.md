# Maomi Glass

用 NSH 0.11.1 在仓库根目录运行 `nsh run apps/glass-studio`。这是一个可调玻璃材质的专注计时器。四张风景来自仓库现有的[玻璃原型](../../docs/glass.html)，随应用离线打包。

1. 在底部切换风景，输入目标，选择 5、25 或 45 分钟后点击「开始专注」。拖动标题调整面板位置，也可以聚焦标题后用方向键移动，按住 Shift 微调。收起面板仍能看到剩余时间。
2. 打开「控制中心」选择「幻彩」，调节填充不透明度，点「全局启用」。右侧预览同步展示专注桌面的材质。窄窗口请向下滚动。返回桌面后，计时、位置和目标仍会保留。
3. 重新进入控制中心。试用「仅面板」「局部套件」和「独立玻璃窗」，查看输入框和弹窗的变化。用「复制桌面材质参数」取得当前桌面的 `createGlassMaterial` 表达式。在高对比度下会回退到实色。
4. 图集中的风景用于对照材质。专注桌面的壁纸独立选择。控制中心支持从本机选择音频，切回专注桌面时暂停。

## 代码与边界

- [Focus.ts](Focus.ts) 用目标结束时间计算剩余秒数，最小化或进入后台时暂停界面刷新，恢复时根据时钟校正。调整系统时间会影响结果。计时和输入只保留在本次会话中。
- [Desktop.tsx](Desktop.tsx) 将 `GlassPanel`、`GlassDock` 与[折射采样](../../cases/glass-lens.tsx) 组合起来。光学采样只作用于面板背景。不同平台的玻璃材质和窗口支持见[能力说明](../../docs/glass.md)。
- [App.tsx](App.tsx) 使用 `RouterView keepAlive` 切换界面，复用 [GlassStudio](../../cases/glass-studio.tsx) 的图集、时钟、音频和套件作用域。两个页面共享材质配置和计时状态。控制中心中的光学采样开关仅控制图集预览。

## 回归

在仓库根目录执行以下命令。脚本会验证计时、暂停、折叠、全局套件、高对比度、草稿及跨页面保持。

```sh
nsh check apps/glass-studio
nsh test apps/glass-studio/App.tsx < apps/glass-studio/smoke.steps
nsh test --target macos --headless apps/glass-studio/App.tsx < apps/glass-studio/smoke.steps
```
