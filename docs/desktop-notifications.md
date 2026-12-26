# 桌面通知

在项目根目录运行 `nsh run`，进入**设置 → 通知**。修改选项后保存，点击**发送测试通知**。授权通过后有 3 秒时间切换到其他应用，离开设置页会取消倒计时。点击测试通知返回设置页。

工作台在订单加载失败、手动刷新完成时检查应用焦点。只要应用还有窗口获得焦点，结果就显示在订单页。切换到其他应用后，系统通知会显示加载失败提示或符合条件的订单数。点击后打开订单页，设置页有未保存的草稿时会先询问。测试通知允许在前台显示。

## 通知设置

| 设置 | 行为 |
| --- | --- |
| 通知 | 沿用已有开关。启动时等待读取偏好，后续以成功保存的设置为准。正常业务消息仅查询通知权限，点击测试按钮时才主动申请权限。 |
| 应用免打扰 | 可选关闭、全天、当地时间 22:00 至次日 08:00。包含开始时刻，结束时恢复。期间跳过通知、授权请求和图标提醒，结束后只处理新消息。 |
| 静音 | 仍提交通知，向系统请求关闭声音。Linux 由桌面服务处理静音提示。 |
| 隐藏消息内容 | 发送前用“工作台有一条新消息”替换标题，并移除正文。ID 使用固定路由名，避免把客户信息带入系统。 |
| 图标提醒 | 默认关闭。启用后，系统接收消息且应用处于后台时才请求一次普通级别的图标提醒。 |
| 从通知中心撤回 | 默认跟随系统。选择 5、15 或 30 秒后，应用从系统接收时开始计时，到期按 ID 撤回。系统可以提前隐藏横幅。定时器依赖应用进程，休眠或异常退出会影响撤回。 |

系统的专注模式、免打扰和按应用设置决定横幅、声音及通知历史。NSH 0.8.1 未提供跨平台的系统免打扰状态查询。图标提醒走独立窗口接口，可能在系统抑制横幅时仍生效。需要完全安静时，使用应用免打扰。

## 平台差异

| 平台 | 系统通知 | 可选图标提醒 |
| --- | --- | --- |
| Windows | Windows Toast，用户在系统设置中关闭应用通知时返回 `denied`。开发宿主可能以 NSH 的名称出现。 | 任务栏窗口按钮闪烁。右下角的[托盘图标](tray.md)由应用单独管理。 |
| macOS | 使用通知中心，需要签名的应用包。直接运行非应用包的开发宿主会返回 `unavailable`。 | 请求 Dock 图标跳动。 |
| Linux | 依赖会话中的 `org.freedesktop.Notifications` 服务。通知历史、静音和点击支持随桌面环境变化，接收点击需要应用仍在运行。 | NSH 向启动器请求标记窗口，是否可见取决于桌面面板。 |
| Web、终端 | 工作台显示桌面通知不可用，页面内仍显示业务状态。 | 无 |

## 接入组件库

在主窗口组件创建时调用一次 `useDesktopNotifications`。显式声明了 NSH capabilities 的应用需要授予 `notifications`。以下示例将授权放在用户操作中，后台任务完成时调用 `finished`。

```tsx
import { currentWindow, useDesktopNotifications } from "maomi-ui/platform";

export function useExportNotifications(openDownloads: () => void) {
  const win = currentWindow();
  const desktop = useDesktopNotifications({
    preferences: () => ({
      quietHours: { start: 22 * 60, end: 8 * 60 },
      duration: 15,
      silent: true,
    }),
    onPress: id => {
      if (id !== "export.orders") return;
      win.focus();
      openDownloads();
    },
  });
  return {
    enable: desktop.requestPermission,
    finished: (rows: number) => desktop.show({
      id: "export.orders",
      title: "订单导出完成",
      body: `已生成 ${rows} 行，点击查看下载文件。`,
    }),
    dismiss: () => desktop.close("export.orders"),
  };
}
```

同一 ID 的操作按顺序执行，替换成功后重新计时。单条消息的 `duration` 以秒计，传 0 时由系统管理。传 `foreground: true` 允许在前台提交。通过 `preferences` 返回 `privateTitle` 可同时隐藏原始标题和正文。接收点击时只处理应用定义的 ID。

`show()` 返回 `submitted` 表示系统已接收。返回 `foreground`、`disabled` 或 `quiet` 表示应用已按策略跳过。权限相关结果为 `default`、`denied` 和 `unavailable`。无效参数返回 `invalid`，提交失败返回 `failed`，实例销毁时返回 `cancelled`。

## 验证

运行 `nsh test tests/desktop-notifications.test.tsx` 验证策略和定时器。运行 `nsh test tests/settings-flow.test.tsx --filter "desktop preferences" --target windows` 验证保存、恢复和全天免打扰。Web 可将目标改为 `web`。

Windows 实机从设置页发送静音测试通知，读取开发宿主的通知历史。普通模式包含测试正文，5 秒档约 4.99 秒撤回。开启隐藏内容后，历史中只有通用标题，原始标题和正文均已移除，约 4.96 秒撤回。图标动画和点击回跳仍需人工核对。macOS 和 Linux 尚未实机验证。
