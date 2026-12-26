# 托盘计时器

在仓库根目录运行 [tray-case.tsx](../cases/tray-case.tsx)。计时器启动时就开始计时，系统托盘默认关闭。计时数据只保存在当前进程中。

```powershell
nsh run cases/tray-case.tsx --target windows
```

1. 点「启用托盘」。到 Windows 通知区域寻找[秒表图标](../cases/media/tray-timer.svg)，也可展开隐藏图标。悬停时提示「Maomi · 计时中」。
2. 右击图标，选择「暂停计时」。窗口中的数字停止变化，图标提示改为「Maomi · 已暂停」。回到窗口点「归零」，读数保持在 `00:00`。再次右击图标，选「继续计时」。
3. 在窗口点「隐藏 5 秒」，单击图标或选择菜单中的「显示主窗口」可提前唤回。若未操作，窗口会在 5 秒后自动恢复。计时期间隐藏窗口不会暂停计时。
4. 选择「关闭托盘」，窗口保持可见，计时状态不变。重新启用后可从菜单选择「退出应用」，也可直接关闭主窗口退出。

在 Web 上运行 `nsh run cases/tray-case.tsx --target web`。网页保留暂停、继续和归零，禁用「启用托盘」，不提供隐藏窗口操作。macOS 的图标位于菜单栏。Linux 需要支持 StatusNotifierItem 的面板。桌面预检无法判断面板能否显示图标。

## 实现

[useTray](../src/framework/platform.tsx) 由唯一的主窗口调用一次。开关关闭时返回 `null`，启用后提供图标、提示、点击回调和菜单。菜单与窗口共用计时操作。托盘配置只跟踪开关和运行状态，秒数变化不会重建菜单。

隐藏窗口前先安排恢复计时器。提前唤回或移除图标会取消这次恢复，避免稍后再次抢占焦点。窗口卸载时清理定时器，`useTray` 清除图标。桌面设置 `Application.setQuitMode("lastWindowClosed")`，保留系统关闭按钮的正常行为。

## 验证

```powershell
nsh check
nsh test tests/tray.test.tsx
nsh test tests/tray.test.tsx --target windows
nsh test tests/tray.test.tsx --target web
./scripts/check-tray.ps1
```

NSH 0.8.1（98b97b1）下，[行为测试](../tests/tray.test.tsx) 在 Headless、Windows 和 Web 各通过 2 项。Headless 和 Windows 均核对主窗口隐藏和自动恢复，Headless 额外断言关闭最后一个窗口会退出。Web 核对计时操作与降级提示。

[Windows 探针](../scripts/check-tray.ps1) 需要 PowerShell 7 和交互式 Explorer 桌面。实测初始、启用、暂停、关闭托盘、再次启用时，Shell 报告的图标数依次为 0、1、1、0、1，测试结束后宿主进程已退出。报告位于 `output/verification/tray/`。探针未实际点击 Explorer 图标和菜单，提示文字、菜单回调与提前唤回请按上面的步骤手动核对。macOS 和 Linux 未实测。
