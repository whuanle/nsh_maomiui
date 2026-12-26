# Maomi UI 本地开发预览

`maomi-ui` 的 `0.1.0-preview.2` 是 NSH 本地源码包。实测工具为 Windows 版 NSH 0.8.1（98b97b1）和 PowerShell 7。包内没有工作台、业务仓库、构建缓存或二进制运行时。各入口仍在预览期，尚未对外发布或签名。

## 生成并运行

从源码仓库根目录执行以下命令。已有 ZIP 可直接展开。请使用仓库外的新目录，避免根项目同时发现两份测试。

```powershell
./scripts/verify-package.ps1 -Targets headless,windows,web
$starter = Join-Path ([IO.Path]::GetTempPath()) ("maomi-starter-" + [guid]::NewGuid())
Expand-Archive -LiteralPath output/verification/package/maomi-ui-0.1.0-preview.2.zip -DestinationPath $starter
Set-Location "$starter/consumer"
nsh check
nsh build --release
nsh test
nsh run
```

省略 `-Targets` 时只跑 Headless。Web 后端需要本机 Chrome、Edge 或 Chromium。脚本用白名单打包，在临时目录解压，用消费者自己的 `nsh.json`、`tsconfig.json` 和 `theme.json` 重新检查类型、读取生成的 `nsh.lock`、构建并测试。仓库内的 `examples/consumer/consumer.spec.tsx` 在包内命名为 `consumer.test.tsx`。只有全部指定目标通过才写出 ZIP 和含 SHA-256 的 `summary.json`。每轮开始会清理 `output/verification/package` 中本脚本的旧产物，失败时可查当轮日志和 JUnit。

## 接入自己的项目

解压目录中的 `maomi-ui` 与 `consumer` 并列。保留包内全部源文件，将 `consumer/theme.json` 复制或合并到应用中，在应用的 `nsh.json` 中合并以下字段。依赖路径相对于该清单。保留版本号前的等号以精确匹配预览版本。

```json
{
  "theme": "theme.json",
  "dependencies": {
    "maomi-ui": { "version": "=0.1.0-preview.2", "path": "../maomi-ui" }
  }
}
```

在消费者目录运行 `nsh run Minimal.tsx`。下面的最小窗口每次点击递增一次计数。

```tsx
import { mount, signal } from "nsh";
import { Button } from "maomi-ui";
import { Window } from "maomi-ui/platform";

mount(() => {
  const count = signal(0);
  return (
    <Window id="main">
      <Button label={`点击 ${count()}`} onPress={() => count.update(n => n + 1)} />
    </Window>
  );
});
```

## 用模板验证两页流程

1. 进入设置，直接保存会提示填写经办人。输入 Lin，启用紧凑布局并保存。中号按钮高度从 32 降至 28，订单页也显示 Lin。
2. 在订单中输入 `102`，选中 PO-102 并点发货。核对经办人和客户，按 Escape 取消。再次发货并确认，状态变为已发货。切回设置再返回，仍可看到更新后的订单。搜索也支持客户名，例如 `松涛 STUDIO`。
3. 在消费者目录运行 `nsh test --target windows` 或 `nsh test --target web`。五个测试覆盖四个子入口的隔离、最小窗口、初始焦点、表单校验与密度、筛选和取消及确认发货。

从 preview.1 升级时替换本地源码包并将依赖版本同步改为 `=0.1.0-preview.2`。设置页用 `<TextField autoFocus ... />` 请求初始焦点。打开模板后直接按 Enter，空的经办人栏应显示“请填写经办人”。独立桌面子窗还需要主动激活窗口，部分宿主需要先按一次 Tab 进入首个字段。

| 模板 | 可替换的部分 |
| --- | --- |
| `App.tsx` | 主 Window、ThemeProvider、页面切换和会话状态。桌面子窗按能力使用 `canMount("Window")` 与 `WindowAdapter`，Web 可改用页内对话框 |
| `Page.tsx` | 页面标题、内容槽和主题间距 |
| `SettingsPage.tsx` | Form 的校验及提交、FormField 绑定、草稿和保存回调 |
| `OrdersPage.tsx` | SearchBox、按订单 ID 维护选择的 DataTable、激活与发货回调 |
| `ShipDialog.tsx` | 受控 Dialog、确认和取消。仅确认触发发货 |

设置和订单只保存在当前窗口的内存中。离开设置会丢弃未保存的修改。真实应用接入存储和接口时需自行处理校验、失败、重试与并发。NSH 0.8.1 中表格可能在切页后继续接收按键，模板在页面退出时调用 `blur()`，在筛选或打开对话框前调用 `select(null)` 和 `blur()`，由业务层保留目标订单 ID。

## 从旧仓库导入迁移

| 原用法 | 预览包入口 | 支持范围 |
| --- | --- | --- |
| `../src/framework` 下的表单、表格、导航、反馈、主题和语言 | `maomi-ui` | 显式列出的组件、类型和辅助函数，完整清单在包内 `index.ts` |
| 原根入口的 `WindowAdapter`、`WindowAdapterProps`、`WindowCloseReason`，以及 `../src/framework/platform` | `maomi-ui/platform` | Window、Tray、Canvas 等宿主能力需按平台检查，预检成功仍可能缺少编解码器或系统服务 |
| `../src/framework/editing` | `maomi-ui/editing` | Editor、TextView、DiffView，依赖宿主编辑能力 |
| `../src/framework/plot` | `maomi-ui/plot` | Plot 需提供文字摘要，其余图元按宿主能力使用 |
| `../src/framework/experimental` | `maomi-ui/experimental` | RichEditor、DockArea、Carousel、ColorPicker、EmojiPicker，契约可能变化 |

例如将原先同一条语句里的 Button 与 WindowAdapter 拆开导入。不要把业务页面、Store、示例或包内相对路径当作公开接口。

```tsx
import { Button, type ButtonProps } from "maomi-ui";
import { canMount, WindowAdapter, type WindowAdapterProps } from "maomi-ui/platform";
```

使用裁剪版 NSH 时需在构建前保留要导入的特性。Windows 和 Web 开发宿主可能报告忽略 Tokens。键盘自动化不覆盖真实读屏、系统输入法或多屏 DPI 验收。macOS、Linux 和移动端暂无本预览包的设备验证结论。
