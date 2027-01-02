# Maomi Glass

在仓库根目录用 NSH 0.11.1 运行 `nsh run apps/glass-studio`。这是一个本地专注应用。点击左上角的侧栏按钮收起或展开菜单，窗口宽度小于 900 点时自动使用短标签。

## 从安排任务到查看记录

1. 在「任务清单」新建任务，输入名称，选好日期和 5、25 或 45 分钟的单次时长。可以搜索、筛选、编辑、勾选完成或删除任务。删除前需要确认，过去的专注记录保留原来的标题。
2. 打开「日程安排」，选择日期查看任务及待办预计时长。这里新建的任务默认安排在所选日期。点击任务右侧的播放按钮开始专注。
3. 在「专注桌面」拖动计时器标题，或聚焦后用方向键移动，按住 Shift 微调。切换页面后，点击侧栏计时按钮返回。切换到其他任务时可以取消，也可以结束当前计时并开始新任务。
4. 倒计时结束后自动记录，也可以专注几秒后点击「结束并记录」。暂停的时间不计入记录。「重置」和改选时长会清除本轮进度。结束一轮专注后可单独确认「完成任务」。
5. 在「专注记录」点选一天查看标题、结束时间和实际用时。左右按钮切换七天的统计区间。跨午夜的一轮计入结束日，日期使用本机时区。

## 玻璃与辅助功能

底部导航切换四张离线壁纸。在「控制中心」选择「幻彩」、调节填充不透明度，点击「全局启用」。专注桌面使用所选材质，侧栏与任务页使用同色系深色底层保证可读性。高对比度使用实色。任务编辑弹窗使用主题配色，避免表单文字受极端透明度影响。

「仅面板」「局部套件」「独立玻璃窗」可对照按钮、输入框和弹窗。「复制桌面材质参数」复制当前 `createGlassMaterial` 表达式。控制中心的图集与桌面壁纸独立，光学采样开关只控制图集预览。音景支持选择本机文件，离开控制中心时暂停。

## 复用与存储

- [App.tsx](App.tsx) 用 `GlassSidebar`、`RouterView keepAlive` 和窗口服务组织五个页面。[UI.tsx](UI.tsx) 统一面板、按钮图标和时长选择。[玻璃组件文档](../../docs/glass.md)介绍如何在其他应用中使用这组控件。
- [Planner.tsx](Planner.tsx) 组合 `Calendar`、`DatePicker`、`TextField`、`Checkbox`、`Dialog` 与玻璃控件。[History.tsx](History.tsx) 使用自定义分段选项展示每日时长。
- [Desktop.tsx](Desktop.tsx) 用 `GlassPanel`、`GlassDock` 和 `Progress` 组织桌面。支持着色器时才启用[折射采样](../../cases/glass-lens.tsx)。四张风景来自[玻璃原型](../../docs/glass.html)。
- [Focus.ts](Focus.ts) 用 `usePersistentState` 在本机保存任务、历史、专注目标、当前计时和壁纸。启动时恢复截止时间，关闭应用期间过期的计时在下次打开时结算。系统时间变化会影响结果。侧栏状态、外观和已应用的玻璃材质单独保存。未提交的编辑草稿只在本次会话中保留。应用不提供账号、云同步或多人协作。

## 回归

在仓库根目录执行以下命令。

```sh
nsh check apps/glass-studio
nsh test apps/glass-studio/App.tsx < apps/glass-studio/smoke.steps
nsh test tests/glass-planner.test.tsx tests/glass.test.tsx
nsh test --target macos --headless tests/glass-planner.test.tsx
```
