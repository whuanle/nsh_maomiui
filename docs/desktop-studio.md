# 桌面反馈与传输校验

运行 `nsh run cases/desktop-studio-case.tsx`，或在工作台嵌入 [DesktopStudio](../cases/desktop-studio.tsx)。只需启用主包、设计集和项目 theme.json。控件从 `maomi-ui-designs/desktop` 导入，通用加载、收藏、复制和进退场仍从 `maomi-ui-designs` 导入。启用局部 `<ThemeProvider kits={[desktopTools]}>` 可统一控件外观。

## 试用路径

1. 文件传输页可拖入或选择本地测试文件，也能点“添加三份样本”。上限为 8 份、每份 1 MiB，拒绝空文件。在两个并发槽间排队，暂停其中一项再模拟断线。恢复后点“仅重试失败项”，再继续暂停项。收起面板仍能看总进度、速率和合并通知。完成后勾选多个记录移除，再撤销。拖动序号调整显示顺序，键盘可聚焦拖动柄并用 Enter 开始、Tab 切换目标，Escape 取消。
2. 本地传输校验将 File 分成 8 KiB 的块，用应用私有 NSH Storage 写入、读回比较并清除，每个工作器最多同时保存一块。对大于一块的文件每块限速 115 ms，便于体验暂停与中断。速度为本次确认字节数除以活跃时间，剩余秒数为估计值。断线是演示故障，整个过程没有网络请求。不会改写原文件或将其移到系统回收站。应用被强制终止时，可能留下尚未清理的临时块，请只使用测试数据。
3. 编辑工作区在两张便笺间切换，修改后停止输入 800 ms 写入私有 Storage。打开故障模拟，再输入，确认未保存标记和重试按钮。关闭故障模拟后重试。切换标签保留草稿，关闭客户端仅恢复已保存文本。
4. 微交互页按中文、英文键或七类场景筛选。每张卡提供重播、重置和最小 TSX 片段。动画按钮不调用应用外部业务，剪贴板仅在明确点击复制时写入。直接操作控件可以验证选中、输入和按下反馈。滑块和仪表读数来自示例，未连接传感器或认证服务。

## 公开 API

```tsx
import { View } from "nsh";
import { Button } from "maomi-ui";
import { useTransferQueue, TransferItem, type TransferWork } from "maomi-ui-designs/desktop";

export function Transfer(props: { send: (work: TransferWork) => Promise<void> }) {
  const queue = useTransferQueue({ concurrency: 1 });
  return <View>
    <Button label="发送" disabled={queue.entries().length > 0}
      onPress={() => queue.enqueue({ name: "notes.md", total: 1024, run: props.send })} />
    {queue.entries().map(item => <TransferItem name={item.name} status={item.status()}
      completed={item.bytes()} total={item.total} bytesPerSecond={item.speed()}
      onPause={item.pause} onResume={item.resume} onCancel={item.cancel} onRetry={item.retry} />)}
  </View>;
}
```

- `useTransferQueue` 随组件释放。非组件场景使用 `createTransferQueue` 并自行调用 `dispose`。复用主包 TaskCenter 的并发、取消、重试和结束协议。每次尝试有独立的 signal 和 attempt，分块前后等待 `checkpoint()`，确认字节后调用 `report(累计字节数)`。暂停仍保留当前槽位，耗时 I/O 必须主动处理 signal。执行器 resolve 表示最终成功，失败应 throw。取消会等待执行器结束再释放槽位，迟到进度不会覆盖新尝试。
- `summary()` 汇总活动速率、完成数、失败数以及字节进度。取消项不计入分母，任一未完成条目缺少总量时 total 为 undefined。单项支持 done、pause、resume、retry、cancel。队列支持 retryFailed、move、remove、undo，撤销保留最近一次移除的整组记录。移除只接受已结束项。
- `AsyncActionButton` 用 status 控制 idle、running、completed、failed、cancelled。收到 running 立即禁用，默认 160 ms 后才出现等待提示。应用应同步切换状态。状态文案可由 labels 覆盖，支持图标、尺寸、颜色和最小宽度。
- `DesktopGauge` 接受 label、variant、value（0 到 1，null 代表无数据）、format、duration 和 color。控件只过渡到外部读数，系统减少动态效果或后台模式立即定位。读数密集时建议应用按帧合并。TransferItem、DesktopGauge、AsyncActionButton 都可用 .styles 定制。

## 参考效果对照

下表各项可在[动效墙](../cases/desktop-motion.tsx)按中文名或英文键查找。重播加载器时短时开启循环，默认空闲静止。已有操作类控件以直接点击触发其原生行为，重播会恢复初态。未完成的专属动效列为增强项。

| 场景与英文键 | 现有、增加或需增强 | 实现与回归 |
| --- | --- | --- |
| 轨道圆点 orbit、形状变换 morph、沙漏 hourglass、双弧 arcs、立方 cube、无限轨迹 infinity、骨架 skeleton | 已有 | Loader、Skeleton，widgets 与 desktop-studio |
| 爱心 like、星标 favorite、复制 copy | 已有 | LikeButton、FavoriteButton、CopyButton，widgets |
| 加入购物车 cart、日夜切换 day | 需增强目标飞行与页面联动 | MotionSwitch、Switch，motion |
| 分格输入 otp、密码可见 password、标签多选 tags | 已有 | OtpInput、TextField、ToggleGroup，controls-input |
| 挂锁 lock、指纹 scan | 新扫描指示，解锁仅预览 | Toggle、DesktopGauge，认证结果须由宿主提供 |
| 倾斜滑块 slider、折叠 accordion、下划线 tabs、翻转 flip、步骤 steps | 已有组合 | Slider、Accordion、Tabs、MotionSwitch、Progress |
| 滚动提示 scroll | 需接实际滚动位置 | MotionSwitch |
| 正在输入 typing、头像 avatars | 已有 | TypingIndicator、AvatarGroup |
| 通知堆叠 stack、解码 decode | 需增强真实队列与逐字符过渡 | MotionGroup、MotionSwitch。传输页另外实测通知合并 |
| 语音脉冲 pulse、充电 battery、信号 signal、均衡 meter、时钟 clock | 新增 | DesktopGauge，desktop-studio 验证电量读数切换与恢复 |
| 分段圆环 ring、上传 upload、移除 remove | 已有进度，云端和垃圾桶拖入需接入 | ProgressRing、Progress、Toggle，传输页实测本地记录撤销 |
| 翻页日历 calendar | 已有组合 | MotionSwitch |

## 验证

运行 `nsh test tests/desktop-queue.test.tsx tests/desktop-studio.test.tsx` 和 `nsh test --target macos --headless tests/desktop-studio.test.tsx`。在 M1 Max、macOS 27.3.1、NSH 0.11.1 上分别通过 6 和 3 项。额外用 AppKit 测试代理拖入 README.md 和 theme.json，校验后加入三份样本，暂停、断线、重连、重试并收起队列，最终 5/5 成功。独立目录只依赖两个包并配置 theme.json，36 个最小示例全部通过 nsh check，单独引用 DesktopGauge 的 Release 入口为 16.2 KB JS。

用 `nsh test --target macos --headless --fps -v cases/desktop-studio-case.tsx` 从标准输入执行 `await app.press("id:desktop-tab-2"); await app.wait(1200); await app.type("id:effect-search","battery"); await app.press("id:play-battery"); await app.press("id:effect-all"); await app.scroll("id:desktop-scroll",1200);`。1060 × 820 点窗口，36 张卡片挂载后空闲采样 727 节点、85.3 MB，空闲一秒 0 次提交。滚动样本显示约 99.5 MB，平均帧耗时 1.75 ms。截图和输入自动化也有开销，数据仅作开发基线。

Windows、读屏、高 DPI 跨屏与多窗口最小化仍需实测。下一步分开验收全部 36 项细节、离屏暂停与长列表虚拟化、可关闭编辑标签与焦点恢复、真实设备消息适配和连续输入延迟。当前临时循环最多运行 4.8 秒，滚出可视区未单独检测。
