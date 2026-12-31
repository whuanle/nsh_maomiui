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
- `DesktopGauge` 接受 label、variant、value（0 到 1，null 代表无数据）、format、duration、active 和 color。控件只过渡到外部读数，系统减少动态效果或后台模式立即定位。读数密集时建议应用按帧合并。TransferItem、DesktopGauge、AsyncActionButton 都可用 .styles 定制。

## 参考效果对照

下表各项可在[动效墙](../cases/desktop-motion.tsx)按中文名或英文键查找。重播加载器时短时开启循环，默认空闲静止。已有操作类控件以直接点击触发其原生行为，单卡重播会重新初始化这些控件。未完成的专属动效列为增强项。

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

在仓库根目录执行以下命令。最后三条需要支持 NSH 桌面测试的环境和 Node.js。首个基准包含六种负载，也能在命令行单独指定一项，例如 `36-motion`。日志写入本地 `.nsh/desktop-*.log`。

```sh
nsh check
node scripts/check-layers.mjs
nsh test tests/desktop-queue.test.tsx tests/desktop-studio.test.tsx tests/desktop-motion.test.tsx
nsh test --target macos --headless tests/desktop-studio.test.tsx tests/desktop-motion.test.tsx
node bench/desktop.mjs
node bench/desktop.mjs 180-eager 180-virtual
node bench/desktop.mjs 36-rest
```

本轮模拟环境 10/10 项、AppKit 隐藏窗口 7/7 项通过。Web 无界面 Chromium 的 desktop-motion 文件 4/4 项通过，单窗口宿主跳过独立窗口断言。后台切换通过模拟生命周期覆盖，AppKit 上另开一个窗口，在其隐藏时把读数从 20% 改成 80%，恢复、最小化和再次聚焦后验证最新值。额外用 AppKit 测试代理拖入 README.md 和 theme.json，校验后加入三份样本，暂停、断线、重连、重试并收起队列，最终 5/5 成功。先前在只依赖两个包并配置 theme.json 的目录里验证了 36 个最小示例，均通过 nsh check，单独引用 DesktopGauge 的 Release 入口当时为 16.2 KB JS。

### 可见性与空闲

`useDesktopMotionActive()` 从 `maomi-ui-designs/desktop` 导出，返回跟踪页面活动状态、应用生命周期、当前窗口可见性、最小化、焦点和减少动态效果偏好的访问器。外部数据仍由业务层更新。离屏时可传 `<DesktopGauge active={false} ... />`，仪表直接显示最新值。通知在悬停、聚焦或窗口隐藏时暂停消失，重新可见后重新开始 7 秒倒计时。保存失败立即隐藏输入提示，保留草稿和重试入口。

动效墙使用与外层 Scroll 共享视口的 List。“重播可见项”只启动可见卡片，普通预览在 2.4 秒后自动停止，慢放在 4.8 秒后停止。滚出窗口、切页或失去焦点会清除预览计时器，返回后需主动重播。列表复用单元时会重建卡片内的临时输入，编辑区草稿和传输任务由页面持有。

`36-rest` 在 1920 × 950 点的实际案例窗口切换紧凑密度、开启慢放并重播，断言 36 项同时处于播放状态且最后一张完整可见。到期后保留 36 项、播放数归零。测试往返切页六次，确认每次离开均卸载全部卡片，返回不会自行播放。静置和卸载后分别采样 3.2 秒，检查最后两次采样的绘制数和提交数是否都为零。

### 性能基准

在 Apple M1 Max、32 GB、macOS 27.3.1、NSH 0.11.1、2× 缩放下使用 AppKit 隐藏窗口。36 项测试占 1920 × 950 点，其余占 1040 × 780 点。基准直接复用展示墙组件，静态组打开减少动态效果，仍按与动效组相同的 700 ms 节拍切换状态。长列表重复 20 组目录，每次探针前滚动 900 点。以下为共享开发机的一轮数据，适合复现和观察相对变化。

| 负载 | 采样秒数 | 估计帧数 | 平均帧耗时 ms | CPU 中位数 | 内存中位数 MB | 节点峰值 | 按下至下一帧中位数 / 最大值 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 单仪表静态 | 7 | 1 | 3.32 | 2% | 34.4 | 27 | 22 / 36 |
| 单仪表动效 | 16 | 572 | 0.85 | 3% | 35.0 | 27 | 21 / 40 |
| 36 项同屏静态 | 6 | 13 | 1.87 | 2% | 62.1 | 689 | 20 / 26 |
| 36 项同屏动效 | 36 | 1395 | 4.35 | 16% | 65.1 | 689 | 16 / 23 |
| 720 项滚动静态 | 16 | 490 | 1.06 | 5% | 79.4 | 1233 | 22 / 26 |
| 720 项滚动动效 | 76 | 3183 | 2.56 | 11% | 80.7 | 1233 | 14 / 22 |
| 180 项静态全挂载 | 17 | 501 | 0.87 | 6% | 155.2 | 3340 | 19 / 26 |
| 180 项静态虚拟列表 | 17 | 514 | 0.98 | 5% | 82.4 | 1233 | 22 / 26 |

帧数为 NSH 每秒 fps 首列的和，平均帧耗时按该列加权 frame 首列估算。静态单仪表绘制样本很少，不宜据此比较绘制速度。每组注入八次按下，测量事件到达 `onPressDown` 至下一次 `requestAnimationFrame` 回调的时间。驱动等待页面稳定可能增加约 2 秒，脚本另记为 `driverWaitMedianMs`。这里没有测量硬件输入到屏幕显示的全链路延迟。

180 张同内容卡片的静态对照中，虚拟列表将内存中位数降低约 46.9%，峰值节点数降低约 63.1%。同时需考虑单元重建开销，平均帧耗时由 0.87 ms 变成 0.98 ms，按下响应中位数由 19 ms 变成 22 ms。720 项滚动测试的起点和终点分别挂载 36 和 56 张，动效组可见播放数分别为 20 和 20。所有负载停止后的最后两次采样均为零绘制、零提交。

仍需在 Windows 和跨 DPI 显示器上实测，并验证读屏、真实输入延迟与长时间内存趋势。专属动画、可关闭编辑标签与选区恢复、真实设备消息适配等增强项见上表和对应任务。
