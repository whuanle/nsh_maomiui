# 桌面工作台试用

在 Windows 项目根目录运行 `nsh run`。首轮验证使用 NSH 0.8.1、1280 × 800 客户区和 100% 系统缩放。测试命令使用 PowerShell 7。

## 演练环境与保存设置

在“组件演练”输入一段文字，依次切到深色、紧凑、English，检查标题、控件、选项和输入值。切换密度后按空格可重新打开菜单，Escape 关闭。高对比模式下检查订单号、坐标轴和弹窗文字。

演练页的外观、语言、密度和动效用于即时预览。“设置”单独保存语言、密度与通知。修改后点击其他页面，“继续编辑”保留草稿，“放弃”恢复上次保存值并前往所选页面。重置只恢复设置，不切换路由。保存成功后重新启动应用检验本地偏好。测试进程使用独立存储。

保存过程中继续修改时，只把提交时的快照记为已保存。后续修改会留下未保存提示。保存失败可重试。启动时延迟读取旧偏好，只合并用户尚未编辑的字段。这组时序可以通过 `nsh test tests/settings-flow.test.tsx` 重放。

## 订单、筛选与编辑

初始 53 条样本，每页 25 条。依次前进，范围应为 1–25、26–50、51–53。最后一页禁用下一页。更换每页数量回到第一页。按客户搜索，再叠加状态筛选，检查零结果和重置。切换页面再返回，应保留查询、排序和页码。

单击 Atlas Workshop，再按客户升序排列。它从第 4 行移动到第 1 行，详情仍指向 ORD-2026-1039。翻页离开选中订单所在页后详情应清空。双击一行或选中后按 Enter 打开编辑器。保存新客户名，刷新、切换页面并返回，检查修改仍在。若名称不再匹配当前查询，先清空筛选再检查。

编辑写入当前应用实例的内存仓库。重启恢复确定性样本，未接入外部订单服务。Windows 使用独立编辑窗，Web 使用内联编辑器。取消编辑时，Escape 只关闭上层确认框，明确放弃后才丢弃草稿。

## 重放关键行为

```powershell
nsh test tests/environment.test.tsx --target windows
nsh test tests/settings-flow.test.tsx --target windows
nsh test tests/overlay-flow.test.tsx --target windows
nsh test tests/orders-flow.test.tsx --target windows
./scripts/verify.ps1 -Targets headless,windows,web -Screenshots
```

最后一条命令执行类型检查、Release 构建、三端测试和 Windows 截图。查看 `output/verification` 下的环境记录、分端 XML、截图。非 Windows 主机去掉 `-Screenshots` 和 `windows`。测试目标 Windows 使用真实宿主，`open(..., { platform: "windows" })` 单独运行时仍是 Headless。

## 6c89ff1 验证记录

对提交归档独立构建，类型检查、Release 构建、Headless 45 项与 Web 45 项均通过。Windows 首次在设置离开确认和保存通知偏好处失败，两项单独连续 5 轮全部通过。在隔离副本中增加开关交互前后的日志后，完整 Windows 套件 45 项通过。未删除、跳过或放宽原有断言，初次失败原因未确定。

Windows 和 Web 均出现 Tokens 提示。Windows 截图确认了当前三种配色的文字和背景变化。未据此认定所有原生样式、真实输入法、系统读屏、高 DPI、多显示器或完整 RTL 均已通过验收。
