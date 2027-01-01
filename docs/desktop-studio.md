# 桌面工作台、传输与连接

运行 `nsh run cases/desktop-studio-case.tsx`，或在工作台嵌入 [DesktopStudio](../cases/desktop-studio.tsx)。只需启用主包、设计集和项目 theme.json。控件从 `maomi-ui-designs/desktop` 导入，通用加载、收藏、复制和进退场仍从 `maomi-ui-designs` 导入。启用局部 `<ThemeProvider kits={[desktopTools]}>` 可统一控件外观。

## 试用路径

1. 文件传输页可拖入或选择本地测试文件，也能点“添加三份样本”。上限为 8 份、每份 1 MiB，拒绝空文件。在两个并发槽间排队，暂停其中一项再模拟断线。恢复后点“仅重试失败项”，再继续暂停项。收起面板仍能看总进度、速率和合并通知。完成后勾选多个记录移除，再撤销。拖动序号调整显示顺序，键盘可聚焦拖动柄并用 Enter 开始、Tab 切换目标，Escape 取消。也能用上下箭头按钮逐项调整。可全选已结束项，或拖到记录回收站移除。混合拖放只跳过无权限、过大、空白或超过剩余容量的条目。
2. 本地传输校验将 File 分成 8 KiB 的块，用应用私有 NSH Storage 写入、读回比较并清除，每个工作器最多同时保存一块。对大于一块的文件每块限速 115 ms，便于体验暂停与中断。速度为本次确认字节数除以活跃时间，剩余秒数为估计值。断线是演示故障，整个过程没有网络请求。不会改写原文件或将其移到系统回收站。应用被强制终止时，可能留下尚未清理的临时块，请只使用测试数据。
3. 编辑工作区有两张便笺，默认停止输入 800 ms 后保存到应用私有 Storage。可以拖动分栏、收起侧栏、关闭标签，再用 `Ctrl+Shift+T` 或 `⌘⇧T` 恢复。标签关闭时保留原输入控件、选区和草稿。模拟离线后输入，观察未保存标记。恢复连接会重试启用自动保存的未保存便笺。也可打开模拟保存失败，关闭后手动重试。按 `Ctrl+S` 或 `⌘S` 手动保存。关闭整个应用仅恢复已保存文本。
4. 微交互页按中文、英文键或七类场景筛选。每张卡提供状态菜单、重播、重置和最小 TSX 片段。动画按钮不调用应用外部业务，剪贴板仅在明确点击复制时写入。直接操作控件可以验证选中、输入和按下反馈。滑块和仪表读数来自示例，未连接传感器或认证服务。
5. 连接与消息页先点连接，尝试高延迟、暂停采样、断线和发送故障。模拟采样暂停两秒后显示数据过期，继续采样后恢复。发送失败的消息可重发或清除。切换到本机存储回环，连接并发送测试文字。本机读数是应用私有存储写入与读回的耗时，旁边的系统网络类型来自 NSH 的 `network()`。消息只在本机比对，随后删除。
6. 同页的模拟蓝牙提供四位配对码，有效期 15 秒，连续三次输入错误后须重新发送。可关闭模拟蓝牙、重连并取消配对。模拟串口可在连接前选择 9600 或 115200 baud，测试占用、取消连接、拔出和重新打开。两种来源均不访问物理设备。
7. 快捷设置提供自动保存开关及失败回滚。可调整保存延迟和延迟告警阈值，非法输入会阻止应用。点恢复默认值重置两项和开关。示例口令只按长度和字符类型给出提示，切页即清除，请勿输入真实密码。
8. 桌面工具提供受控输入电平、静音、模拟录制和回放缓冲。电平按帧合并，录制按实际经过时间计时，暂停时间不计入时长。切页或断开输入自动暂停。不会申请麦克风权限、采集声音或生成录音。还可选日期、展开悬浮工具栏和重置模拟。启动时加 `--fps` 可查看 NSH 的帧率、掉帧比例及进程内存，宿主没有提供的读数显示为缺失。
9. 按 `Ctrl+Shift+K` 或 `⌘⇧K` 打开快捷查找。输入中文或英文关键词后，匹配部分加粗并加下划线。上下键切换命令，回车执行，Esc 关闭。清空后可重用最近三个入口。输入变化时重新计时 140 ms，查找过程中禁止执行旧结果。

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
- `summary()` 汇总活动速率、运行、排队、暂停、完成、失败、取消数量以及字节进度。总量已知、有正速率且没有暂停或失败时，`remainingSeconds` 返回当前速度下估算的剩余秒数。取消项不计入分母，任一未完成条目缺少总量时 total 为 undefined。单项支持 done、pause、resume、retry、cancel。队列支持 retryFailed、move、remove、undo，撤销保留最近一次移除的整组记录。移除只接受已结束项。
- `AsyncActionButton` 用 status 控制 idle、running、completed、failed、cancelled。收到 running 立即禁用，默认 160 ms 后才出现等待提示。应用应同步切换状态。状态文案可由 labels 覆盖，支持图标、尺寸、颜色和最小宽度。
- `DesktopGauge` 接受 label、variant、value（0 到 1，null 代表无数据）、format、duration、active 和 color。控件只过渡到外部读数，系统减少动态效果或后台模式立即定位。读数密集时建议应用按帧合并。TransferItem、DesktopGauge、AsyncActionButton 都可用 .styles 定制。

## 连接组件和行为

会话标题中的条数反映当前保留的历史。`sentCount()` 和 `receivedCount()` 分别累计本会话确认送达及接收的消息数，断线重连保留，切换来源创建新会话。只计入当前连接的有效回执与成功接纳的来信。收到重复轮询、过期回执或移除旧行时，累计值不变。「待重试」只统计目前仍可操作的失败记录。

固定的状态、收发计数和待重试提示使用 `accessibilityLiveRegion="polite"`。历史行保留可读文字，插入新消息不会因行号变动重新播报历史状态。高频遥测和动画不进入实时播报区域。

```tsx
import { DesktopConnectionPanel, type DesktopSource } from "maomi-ui-designs/desktop"

export function Device(props: { source: DesktopSource, visible: boolean }) {
  return <DesktopConnectionPanel source={props.source} visible={props.visible}
    intervalMs={1000} staleAfterMs={5000} timeoutMs={8000} alertMs={250} />
}
```

- 为每个会话提供稳定的 `source` 对象，包含 `name`、`kind` 和 `open(signal)`。模拟、本机和服务分别标记为 `simulation`、`local` 和 `service`。首次挂载等待用户连接。切换对象会销毁旧会话。工作台为每个来源保留独立草稿，隐藏时断开连接，恢复后仅重连先前已连接或正在打开的来源。
- `open` 返回 `DesktopLink`。它的 `read(signal)` 返回 `DesktopSample` 或 null。返回 null 表示这次没有新样本，上次读数仍会过期。返回样本中的 `latencyMs: null` 表示当前没有有效读数。负值、非有限值同样显示为缺失。`typing` 指示对方正在输入，`incoming` 携带消息 ID 与正文。每次只发起一个采样请求，保留最近 128 个接收 ID 用于去重。
- `send({ id, text }, signal)` 在确认送达时 resolve，可返回一条回复，拒绝时显示发送失败。同一消息重试复用客户端 ID，服务端应按该 ID 幂等处理。会话最多保留 24 条记录，优先清除已完成记录。全部待处理时保留草稿并提示先重试或清除。断开或超时会中止本次连接、调用可选的 `close()`、标记未决消息失败，并忽略旧连接迟到的结果。
- 自绘控件可调用 `useDesktopConnection(source, options)`，组件卸载自动释放。其他场景用 `createDesktopConnection` 并自行 `dispose()`。调用 `connect`、`disconnect`、`refresh`、`send`、`retry(id)`、`dismiss(id)` 控制会话，用 `phase()`、`sample()`、`quality()`、`messages()` 读取响应式状态。

### 显式接入应用服务

[案例适配器](../cases/desktop-sources.ts)独立于设计集。应用可把自己的 `DesktopSource` 作为 `<DesktopStudio service={source} />` 的额外来源。也可选用 `httpDesktopSource(origin)`，为对应域名单独授予 NSH 网络权限。只接受 HTTPS 源或 `http://127.0.0.1:端口`，不带路径、尾斜杠、凭据或重定向。默认案例没有外部服务。

| 操作 | 适配器契约 |
| --- | --- |
| GET /status | 返回包含可选 id、text、typing 的 JSON。读数为一次实际请求的往返时间 |
| POST /messages | 请求体带 id 和 text，响应的 id 必须匹配，可追加 reply。错误 ID 不视为送达 |
| GET /notes/Brief 或 /notes/Notes | 返回 text 和强 ETag。工作区首次显示时读取 |
| PUT /notes/Brief 或 /notes/Notes | 请求体带 text，If-Match 携带上次 ETag。成功或 HTTP 412 都应返回服务端最新 text 和 ETag |

服务便笺通过独立的 `notebook={httpDesktopNotebook(origin)}` 显式接入，与默认本地便笺隔离，不会复制已有本地内容。冲突时展示最新内容摘要，选择采用存储版本或用草稿覆盖。覆盖仍校验版本，其他客户端再次写入时会再次要求选择。便笺最多 4000 个 UTF-16 代码单元。默认本机模式监听 Storage 的其他窗口变更，并在保存前比较当前内容。Storage 不提供原子条件更新，严格并发控制需用服务端版本契约。

嵌入时可用 `onGuard` 接收退出检查函数，在路由切换或关闭窗口前等待其结果。它等待进行中的写入，检查已关闭标签，允许取消、放弃或保存全部。写入失败会重新打开未保存的便笺。强制终止进程时没有机会询问。

## 参考效果对照

下表各项可在[动效墙](../cases/desktop-motion.tsx)按中文名或英文键查找。重播加载器时短时开启循环，默认空闲静止。点卡片右上角的分类按钮选择初始或变更后状态，设备仪表另有离线状态。播放保留已输入的文本，重置才清空临时状态。订单、设备和认证均使用示例数据。

| 场景与英文键 | 实现情况 | 实现与回归 |
| --- | --- | --- |
| 轨道圆点 orbit、形状变换 morph、沙漏 hourglass、双弧 arcs、立方 cube、无限轨迹 infinity、骨架 skeleton | 已有 | Loader、Skeleton，widgets 与 desktop-studio |
| 爱心 like、星标 favorite、复制 copy | 已有 | LikeButton、FavoriteButton、CopyButton，widgets |
| 加入购物车 cart、日夜切换 day | 已增强 | 加入后飞入计数，Switch 只切换卡片内明暗色，避免改变其他示例 |
| 分格输入 otp、密码可见 password、标签多选 tags | 已有 | OtpInput、TextField、ToggleGroup，controls-input |
| 挂锁 lock、指纹 scan | 新扫描指示，解锁仅预览 | Toggle、DesktopGauge，认证结果须由宿主提供 |
| 倾斜滑块 slider、折叠 accordion、下划线 tabs、翻转 flip、步骤 steps | 已有组合 | Slider、Accordion、Tabs、MotionSwitch、Progress |
| 滚动提示 scroll | 已增强 | Scroll 的实际偏移、顶部跳转与方向提示，desktop-motion |
| 正在输入 typing、头像 avatars | 已有 | TypingIndicator、AvatarGroup |
| 通知堆叠 stack、解码 decode | 已增强 | MotionGroup 逐条标记已读，逐字符计时器随可见性停止，读屏使用完整文案。传输页另测通知合并 |
| 语音脉冲 pulse、充电 battery、信号 signal、均衡 meter、时钟 clock | 新增 | DesktopGauge，desktop-studio 验证电量读数切换与恢复 |
| 分段圆环 ring、上传 upload、移除 remove | 已增强 | ProgressRing、Progress 和 Draggable / DropZone，支持键盘移除和撤销。传输页另有真实本地校验，不上传文件 |
| 翻页日历 calendar | 已增强 | MotionSwitch 逐日翻页，自动跨月和跨年 |

## 验证

在仓库根目录执行以下命令。独立工程和性能基准需要支持 NSH 桌面测试的环境和 Node.js。首个基准包含六种负载，也能在命令行单独指定一项，例如 `36-motion`。日志写入本地 `.nsh/desktop-*.log`。

```sh
nsh check
node scripts/check-layers.mjs
nsh test tests/desktop-{connection,tools,workspace,queue,studio,motion}.test.tsx
nsh test --target macos --headless tests/desktop-{connection,tools,workspace,queue,studio,motion}.test.tsx
nsh test --target web --headless tests/desktop-{connection,tools,workspace,queue,studio,motion}.test.tsx
node bench/desktop/connection.mjs
node bench/desktop/snippets.mjs
node bench/desktop.mjs
node bench/desktop.mjs 180-eager 180-virtual
node bench/desktop.mjs 36-rest
```

六份专项测试在默认环境、macOS 隐藏窗口和无界面 Chromium 中各通过 25 项。上面的测试文件列表用了 Bash 和 Zsh 支持的花括号展开。Web 环境可用 `--browser` 指定 Chromium 可执行文件，单窗口宿主跳过独立窗口断言。后台切换通过模拟生命周期覆盖，AppKit 上另开一个窗口，在其隐藏时把读数从 20% 改成 80%，恢复、最小化和再次聚焦后验证最新值。额外用 AppKit 测试代理拖入 README.md 和 theme.json，校验后加入三份样本，暂停、断线、重连、重试并收起队列，最终 5/5 成功。先前在只依赖两个包并配置 theme.json 的目录里验证了 36 个最小示例，均通过 nsh check，单独引用 DesktopGauge 的 Release 入口当时为 16.2 KB JS。

[独立验证脚本](../bench/desktop/connection.mjs)在 output 新建仅依赖主包和设计集的工程。脚本只授予临时目录读取权限、窗口、文件选择及回环地址网络能力。它在 macOS 隐藏窗口中混合拖入四份生成的文件，接收两份并拒绝空文件和超限文件，拖入记录回收站再撤销，逐字节验证原件未变。随后验证真实 HTTP 服务错误回执、同 ID 重发、退出时的未保存检查、离线恢复及连续两次 412 冲突。脚本输出目录内保留日志和截图。使用 Windows 测试代理时需先确认 `dropFiles` 的平台支持。

[卡片复制验证](../bench/desktop/snippets.mjs)在隔离的 NSH 测试剪贴板中逐一重播、复制和重置 36 个示例，检查单独重播不会写剪贴板。随后在只依赖 maomi-ui 和 maomi-ui-designs 的新项目离线检查、构建所有片段，在桌面宿主逐一核对非空布局。卡片给出最小用法，整页源码和业务流程可以在 Gallery 的代码页切换文件查看。

在[主题设计器](theme-studio.md)的动效页调节控件响应、速度和缓动，再点更新读数。DesktopGauge 可单独覆盖 duration，减少动态效果时直接显示目标值。

### 可见性与空闲

`useDesktopMotionActive()` 从 `maomi-ui-designs/desktop` 导出，返回跟踪页面活动状态、应用生命周期、当前窗口可见性、最小化、焦点和减少动态效果偏好的访问器。外部数据仍由业务层更新。离屏时可传 `<DesktopGauge active={false} ... />`，仪表直接显示最新值。通知在悬停、聚焦或窗口隐藏时暂停消失，重新可见后重新开始 7 秒倒计时。保存失败立即隐藏输入提示，保留草稿和重试入口。

动效墙使用与外层 Scroll 共享视口的 List。“重播可见项”只启动可见卡片，普通预览在 2.4 秒后自动停止，慢放在 4.8 秒后停止。滚出窗口、切页或失去焦点会清除预览计时器，返回后需主动重播。列表复用单元时会重建卡片内的临时输入，编辑区草稿和传输任务由页面持有。

`36-rest` 在 1920 × 950 点的实际案例窗口切换紧凑密度、开启慢放并重播，断言 36 项同时处于播放状态且最后一张完整可见。到期后保留 36 项、播放数归零。测试往返切页六次，确认每次离开均卸载全部卡片，返回不会自行播放。静置和卸载后分别采样 3.2 秒和 5.5 秒，检查最后两次采样的绘制数和提交数是否都为零。

### 性能基准

在 Apple M1 Max、32 GB、macOS 27.3.1、NSH 0.11.1、2× 缩放下使用 AppKit 隐藏窗口。36 项测试占 1920 × 950 点，其余占 1040 × 780 点。基准直接复用展示墙组件，静态组打开减少动态效果，仍按与动效组相同的 700 ms 节拍切换状态。长列表重复 20 组目录，每次探针前滚动 900 点。以下为共享开发机的一轮数据，适合复现和观察相对变化。

| 负载 | 采样秒数 | 估计帧数 | 平均帧耗时 ms | CPU 中位数 | 内存中位数 MB | 节点峰值 | 按下至下一帧中位数 / 最大值 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 单仪表静态 | 6 | 9 | 0.27 | 1% | 34.8 | 27 | 19 / 19 |
| 单仪表动效 | 12 | 525 | 0.34 | 2% | 44.9 | 27 | 19 / 19 |
| 36 项同屏静态 | 7 | 15 | 3.48 | 3% | 74.2 | 888 | 19 / 20 |
| 36 项同屏动效 | 33 | 1746 | 1.69 | 12% | 116.2 | 896 | 20 / 20 |
| 720 项滚动静态 | 17 | 622 | 0.91 | 6% | 100.8 | 1610 | 20 / 20 |
| 720 项滚动动效 | 60 | 3111 | 2.16 | 13% | 124.7 | 1608 | 20 / 29 |
| 180 项静态全挂载 | 17 | 584 | 1.25 | 10% | 187.4 | 4335 | 19 / 20 |
| 180 项静态虚拟列表 | 16 | 593 | 1.05 | 7% | 99.2 | 1610 | 20 / 20 |

帧数为 NSH 每秒 fps 首列的和，平均帧耗时按该列加权 frame 首列估算。静态单仪表绘制样本很少，不宜据此比较绘制速度。每组注入八次按下，测量事件到达 `onPressDown` 至下一次 `requestAnimationFrame` 回调的时间。驱动等待页面稳定可能增加约 2 秒，脚本另记为 `driverWaitMedianMs`。这里没有测量硬件输入到屏幕显示的全链路延迟。

180 张同内容卡片的静态对照中，虚拟列表的内存中位数从 187.4 MB 降到 99.2 MB，峰值节点数从 4,335 降到 1,610，平均帧耗时从 1.25 ms 降到 1.05 ms。720 项滚动测试的起点和终点分别挂载 36 和 56 张，动效组可见播放数分别为 20 和 24。六次切换后保留页面的三个完整采样均为零帧零提交。卸载后首次采样包含切换开销，随后连续四次零帧零提交。

消息服务与版本冲突验证使用本机 HTTP 回环。AppKit 验证 2× 显示、键盘操作及可访问性树。Windows 窗口行为、不同物理 DPI 显示器间迁移、真实蓝牙配对、物理串口、麦克风输入和生产服务契约仍需对应环境。

### 辅助功能实测

用 macOS 辅助功能接口读取本应用前台窗口。搜索框有「搜索效果」说明和 battery 值，重播前后「电池充电」组的说明分别是 36% 和 88%。VoiceOver 在测量时关闭，事件观察器能读到焦点和输入值更新，未收到系统播报事件。该记录只验证应用暴露的语义。

用 Chromium 分别在 100%、125%、150%、200% 设备像素比下进入打包后的 Gallery，按坐标打开菜单、切换页面、输入筛选并重播，四次结果均为 88%。另在模拟连接中开启高延迟再恢复，令消息发送失败并重试。监测可见的 aria-live 元素时，待重试 1、已送达 1 和收到 2 分别出现一次，行号变化没有触发旧消息播报，仪表未设为实时播报。真实读屏语音、输入设备和跨物理屏移动应在目标机器复测。
