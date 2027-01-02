# 桌面播放器

打包版 [Maomi Player](../apps/video-studio) 可直接打开。源码版需要 Rust 和 Cargo，在仓库根目录运行 `nsh run apps/video-studio`。用「打开文件」或拖放选择视频，输入媒体直链或点击「在线 HLS」「在线 MP4」试播。点击笔记可定位片段，输入文字并按 Enter 可标记当前时刻。使用 `node examples/video/launch.mjs run Player.tsx` 为同一界面启用 FFmpeg。

仓库根目录运行 `nsh run cases/video-studio-case.tsx`。保留[六秒无声样片](local-video.md)。用“打开文件”授权本地文件，拖入媒体或播放列表，也可直接输入媒体地址。播放本地列表时，请把 M3U 和引用的本地文件一同拖入，或在报错后点“授权本地文件”多选所需文件。列表本身不授予其他文件的读取权限，授权后保留选集。播放默认静音，音量滑条和静音独立。空格播放或暂停，Alt + 左右键前后五秒，Alt + M 切换静音，Alt + Enter 切换当前窗口的全屏模式。输入框编辑时不接管快捷键。

## 多轨 MKV 与 RTSP

桌面机上先确保 Node、NSH 0.11.1、ffmpeg 和 ffprobe 都在 PATH。下列两种启动方式只给[独立示例](../examples/video)启用外部解码。

```sh
node examples/video/launch.mjs
node examples/video/launch.mjs --fixtures
```

第二条命令生成 16 秒测试图、330 Hz 和 660 Hz 测试音、两条文字字幕、MP3、WebVTT 和两类播放列表，退出后清理。点击 MKV，选择 zho 字幕，播放并跳转。点击 High 音轨，等播放器切源后检查时间，再选 eng 字幕或点 WebVTT 载入外挂字幕。点击 M3U 后可依次体验有效 MP3、缺失地址和 HLS 点播。失效项保留在列表中，可重试或跳至下一项。

- NSH 的 VideoRef 只暴露 seek，没有轨道枚举或切换接口。独立示例通过 NSH 的文件授权检查后，用 ffprobe 列出本机文件的音轨及字幕编号、语言、名称和默认标记（★）。支持 MKV、WebM、AVI、MP4、M4V、MOV、MP3、M4A、WAV、FLAC、AAC、Ogg 和 Opus 输入，具体编码取决于 FFmpeg 构建。MP3 直接复制音频流，保持时长与音质。仅接受本次启动器生成的固定测试文件作为免选样片。换音轨时卸载旧播放器，仅映射所选音轨。AAC 音轨与 H.264 视频流直接复制，其他编码转成 AAC 和 H.264。新文件就绪后恢复时间及暂停状态。大文件转换需要等待和临时磁盘空间，当前没有无缝切换或硬解承诺。
- RTSP 使用 FFmpeg TCP 拉流并转换为本机 HLS，两个约一秒的片段就绪后交给宿主。断流时旧连接停止，点击“重新连接”建立新流。直播隐藏跳转和倍速。桌面宿主仍须支持 HLS。独立示例在 127.0.0.1 随机端口以随机路径提供本次生成的媒体，GET 和 HEAD 仅限指定格式的静态文件。切源或停止后，独立解码器等写入进程退出，再通过同一随机路径发出 DELETE。服务只允许按生成的编号清理那次转码的输出与分段，不能指定任意路径、输入文件或内置样片。退出启动器时再清理整个临时目录。请仅访问可信片源。RTSP 地址不显示在列表或播放器错误中，但系统进程检查工具可能读到 FFmpeg 参数。带密码的设备建议使用授权的临时转发地址。
- 核心和组件包不需要进程权限。普通工程自行传入实现了 `MediaDecoder` 的适配器，参考 [MediaDesk](../cases/media-desk.tsx) 和 [decoder.ts](../examples/video/decoder.ts)。open 返回释放函数，切源、停止和卸载都调用。切源时中止正在读取的清单、ffprobe 和字幕提取。关闭或切换字幕也会中止旧字幕请求。捕获的旧请求若晚于下次选源返回，会被忽略。本地解码只允许文件协议并限制解复用器类型，避免把伪装的列表当作普通音视频。

## 时间轴和弹幕

独立应用的[画面和控制栏](../apps/video-studio/Stage.tsx) 与 Gallery 的[精简布局](../cases/media-desk.tsx) 都使用下列组件。可在 Gallery 的「视频播放」里打开「示例弹幕」并播放日出样片。

```tsx
import { Danmaku, VideoTimeline } from "maomi-ui-video";

// 将两个组件放入已经挂载 Video 的容器，和解码器共用以秒为单位的进度。
<Danmaku position={position()} items={[
  { time: 2, text: "天亮了", color: "#86f4d6", mode: "scroll" },
  { time: 4, text: "山顶", mode: "top" },
]} />
<VideoTimeline position={position()} duration={duration()} markers={[2, 4]}
  disabled={!canSeek()} onSeek={seek} />
```

`VideoTimeline` 接收秒数标记，悬停显示目标时间。拖动中只更新预览，松开才调用 `onSeek`。放在画面上时可以启用 `overlay`。直播或缺少时长时应隐藏或禁用定位。

`Danmaku` 绝对定位在父容器内，忽略指针事件。它按 `position` 显示最近六秒的评论，暂停和回看都跟随播放器。画面最多容纳六行，同一行保留最新的一条。系统要求减少动态效果时固定显示。`opacity` 取 0 到 1。数据存储和发送由调用方负责。Maomi Player 仅在本次播放列表内保留本地弹幕。

## 可复用格式处理

从 `maomi-ui-video` 导入 `mediaPath`、`mediaItem`、`parseMediaPlaylist`、`parseSubtitles` 与 `subtitleAt`。普通 M3U 最多 1,000 项、2 Mi 个字符，按原列表 URL 解析相对路径、EXTINF 标题与正时长。网络列表按重定向后的最终地址解析相对路径，禁止指向 file URL 和 Windows 路径。HLS 识别 EXT-X 标签，整份清单只生成一个播放项。对直接读取的网络 HLS 清单，先检查分片、变体、密钥、音轨和初始化段的 URI。后续清单更新及子清单由系统媒体服务加载，仍应使用可信片源。字幕限制为 4 Mi 个字符，支持 UTF-8 SRT、WebVTT、标准 ASS Dialogue 文本，忽略富样式和绘图。时间单位为秒，区间左闭右开，正偏移推迟显示，重叠时优先最近开始的一条。

```ts
import { parseMediaPlaylist, parseSubtitles, subtitleAt } from "maomi-ui-video";
const list = parseMediaPlaylist("#EXTM3U\n#EXTINF:12,示例\nclip.mp4", "/demo/index.m3u");
const cues = parseSubtitles("1\n00:00:00,100 --> 00:00:02,000\n早上好");
const caption = subtitleAt(cues, 1.0, 0.5);
```

## 复测

```sh
nsh test tests/video.test.tsx tests/video-studio.test.tsx tests/video-overlays.test.tsx
nsh test --target macos --headless tests/video.test.tsx tests/video-studio.test.tsx tests/video-overlays.test.tsx
node examples/video/launch.mjs --player
node examples/video/launch.mjs --fixtures test --target macos --headless App.tsx < examples/video/playback.steps
# 还需要支持 libvpx、libopus 和 libmp3lame 的 FFmpeg
node examples/video/launch.mjs --formats test --target macos --headless -v App.tsx < examples/video/formats.steps
node examples/video/launch.mjs --profile
# 另需 MediaMTX 1.23.0，使用本机 127.0.0.1:28554
node examples/video/rtsp.mjs
# macOS 通过 lsof 统计本次启动的服务连接
node examples/video/rtsp.mjs --release
```

| 片源 | macOS 27.3.1 arm64，AppKit，NSH 0.11.1 | 其他宿主 |
| --- | --- | --- |
| H.264 MP4 | 本地播放、暂停、跳转、结束及错误恢复通过 | 原有 Windows 与 Web 检查见样片文档 |
| MKV，H.264 + 2 × AAC + 2 × SubRip | FFmpeg 9.1 转换，16 秒样片载入 332 ms，跳到 8 秒后换轨到 9 秒，中文、英文和外挂 WebVTT 随进度显示 | 需安装工具，Windows / Linux 待实测 |
| MP3 | 本地 M3U 拖入后识别时长，回环 HTTP 播放进度实测，16 秒素材载入 142 ms | 待实测 |
| 在线 M3U 与 HLS 点播 | 相对路径、404 提示、向后选集恢复，HLS 播放进度推进 | 依赖系统 HLS 解码 |
| RTSP，H.264 + AAC | 本地 MediaMTX 直播首次载入 4,020 ms，停推后显示断流，恢复后 4,019 ms 重新载入。停止后检查连接只剩发布端。NSH 进程约 39 至 81 MB，期间 CPU 峰值 20%，不含转码器 | 需额外解码与宿主 HLS 支持，Windows 待实测 |
| MOV，H.264 + AAC | 通过原生组件播放 | 待实测 |
| WebM，VP8 + Opus | 原生组件报 Cannot Open。本地文件经独立示例 FFmpeg 转换后通过 | 待实测 |
| AVI，MPEG-4 Part 2 + MP3 | 原生组件报 Cannot Open。本地文件经独立示例 FFmpeg 转换后通过 | 待实测 |
| WAV，PCM 16 位，FLAC | 两种均通过原生组件播放 | 待实测 |

格式矩阵由本机生成五秒测试片。原生组件通过回环 HTTP 加载，FFmpeg 回退使用同一批本地文件。成功播放要求进度从零走到一秒，并验证停止时已卸载视频。

## 切源与持续播放

`--profile` 从同一个 16 秒 MKV 生成约 192 秒的 MP4。第一组执行十轮 MKV 播放、切音轨、MP3、HLS、停止。第二组在新窗口播放 MP4，每两秒读取一次实际进度与缓冲状态，共九十次。命令约需四分钟，也可追加 `--filter switch` 只测切源。退出前报告未回收的转码文件数及总字节数。

| 测试 | 宿主 CPU 均值 / 峰值 | 宿主内存峰值 / 停止后 | 结果 |
| --- | --- | --- | --- |
| 切源，修改前 | 13.47% / 23% | 63.2 / 57.1 MB | 遗留 20 个文件，32,168,850 字节 |
| 切源，修改后 | 11.51% / 19% | 64.8 / 59.6 MB | 遗留 0 个文件 |
| 连播，修改前 | 3.99% / 20% | 73.0 / 48.6 MB | 187.614 秒内播放至 187 秒 |
| 连播，修改后 | 4.10% / 20% | 72.8 / 49.0 MB | 187.604 秒内播放至 187 秒 |

数据来自 macOS 27.3.1 arm64 的 AppKit 隐藏窗口与 NSH 0.11.1 的 `--fps` 每秒日志，两组各一次。CPU 取有效采样平均值，不含 Node、FFmpeg 和系统媒体服务。停止后取结束前最后一条采样。两轮连播的九十次采样均未发现进度停滞或缓冲状态。此频率不能排除短时卡顿。本轮确定的改进是及时释放磁盘缓存，内存与 CPU 差异尚不足以说明稳定趋势。

## RTSP 鉴权与释放

`rtsp.mjs --release` 仅向本机发布一条流，使用临时凭据限制读取。匿名访问进入重试状态，带授权的请求可以播放。实测三次播放时 MediaMTX 均有两个已建立的 TCP 连接。切到日出样片、主动停止和关闭窗口后分别只剩一个发布连接。脚本检查连接数是否依次为 2、1、2、1、2、1。配置仅保存在本次启动的私有临时目录，结束时清理。

上表中载入时间是发起至 onLoad 的单次测量。首次画面、回环延迟和内容同步的独立测量见下文。测试服务器只监听回环地址，读取鉴权使用临时密码。脚本检查播放器文本和输出行，含测试密码或 RTSP 用户信息的行会被抑制并令测试失败。

## macOS 实测与复测命令

本轮使用 macOS 27.3.1 arm64、NSH 0.11.1、FFmpeg 9.1、MediaMTX 1.23.0、Swift 6.4.4。测试图和单频测试音都由本机生成。命令在仓库根目录执行，独立启动器使用 AppKit 隐藏窗口。信号测量需要 macOS 15 及以上和安装了 Swift 的 Xcode 命令行工具。RTSP 命令请逐条运行，使用同一个本地端口。

```sh
node examples/video/launch.mjs --matrix
node examples/video/network.mjs
node examples/video/launch.mjs --fixtures test --target macos --headless -v App.tsx < examples/video/fullscreen.steps
node examples/video/launch.mjs --signals
node examples/video/launch.mjs --signals-calibrate
node examples/video/rtsp.mjs --signals --baseline
node examples/video/rtsp.mjs --signals
node examples/video/launch.mjs --profile --minutes=15 --filter continuous
node examples/video/launch.mjs --profile --filter switch
```

设置 `MAOMI_VIDEO_SHOTS` 为专用输出目录，可以保存测试截图。部分系统的隐藏窗口截图不含视频层。此时打印 `NSH_FIRST_UNAVAILABLE`，仍可读取独立观察器的报告。设置 `MAOMI_VIDEO_REQUIRE_PIXELS=1` 可要求三张截图都含有可读标记，缺少时返回失败。

### 文件授权、字幕和队列

`--matrix` 同时检查授权前后的行为。单独拖入列表后，未授权的相对路径 MP3 不会交给 FFmpeg。将文件与列表一同拖入后，MP3 经授权、重封装、播放，时长为 16 秒，音量从 60 调到 42。曲终自动播放回环 HTTP 样片，然后关闭连续播放，进入缺失条目，后退到有效样片，再向前跳过失效项到 HLS 点播。另一路持续更新的直播清单播放期间显示 LIVE，隐藏进度与倍速。读取播放列表时保留 EXT-X-ENDLIST 标志，避免直播窗口被正时长误判为点播。

`network.mjs` 在独立回环端口模拟另一台 HTTP 服务器。实际完成 302 重定向、跨数据块的 UTF-8 中文标题解析、相对 MP3 范围读取与播放。选中带本地片段引用的 HLS 时在挂载前拒绝。另有两条延迟响应，分别在切源和停止时由播放器中断，服务器观察到两次提前断开，零次逾期发送。此实验不连接公网。

播放器回归覆盖中英文内嵌字幕与独立的 ASS、SRT、WebVTT，检查关闭、前后五秒跳转、±0.5 秒偏移与字号。样片时间零时，提前 0.5 秒出现第一条字幕，恢复偏移后消失。调大字号后文字实测高度从 20 到 29 点。空格、Alt + 左右、Alt + M、编辑框不接管快捷键在隐藏 AppKit 与 Web 运行。模拟桌面还检查编辑框有焦点时不接管 Alt + Enter。测试播放器只在暂停时切换自身的静音状态。

`fullscreen.steps` 在隐藏的原生 AppKit 测试窗口播放静音 MKV，先用 Alt + Enter 进全屏、用按钮退出，再反向操作。两轮均观察到窗口模式 normal → fullScreen → normal，视频布局宽度依次为 884 → 1500 → 884 点。五次读取的进度依次为 1、2、3、4、5 秒，播放和静音状态持续保留，停止后视频卸载。

### 首帧与音画同步

`--signals` 在 MKV 画面写入黑白标记。两条音轨分别用 330 Hz 和 660 Hz，每秒一次 125 ms 的脉冲，左上角同时闪白。测量分三层。

| 观测点 | 本次数据 | 含义 |
| --- | --- | --- |
| NSH 的 onLoad | 222 ms，换轨 163 ms | 宿主报告载入完成 |
| NSH 内容截图 | 首张在选源后 639 ms 内看到标记 | 这是首次确认画面的时间上界，包含驱动等待与截图耗时 |
| 静音 AVFoundation 观察器 | 两个输出的首个像素缓冲分别在 245.1 和 256.6 ms 可读 | 在同一份重封装输出上另建 AVPlayer，从构造资源开始计时 |

NSH 在第 6 秒切换音轨，切换前后显示的整数秒均为 6，随后进度与中文字幕继续推进。独立观察器用 AVPlayerItemVideoOutput 检测真实闪白画面，用 MTAudioProcessingTap 检测真实 PCM 音脉冲。每轨采集 212,992 个样点。跳过启动脉冲后，四次匹配的音频起点减视频画面时间分别为 +0.3 ms 和 +0.2 ms。以每个脉冲起点后 100 ms 的两种频率分量相比，目标频率至少高出 69.6 dB。单独的 `--signals-calibrate` 人为推迟音频 125 ms，两轨八次均测到 +125.2 ms。内容对齐按检测出的信号和播放器时间轴计算，受 24 帧/秒采样精度限制，不能据此宣称设备级亚毫秒同步。

缓冲回调可能早于视频取像。此轮同一脉冲的音频缓冲提前约 322 至 386 ms 抵达，属于解码预取。观察器首两帧间隔约 454 ms，后续帧间隔的第 95 百分位约 45 ms，没有再出现超过 100 ms 的间隔。探针的播放器音量设为零，音频取样后将输出缓冲归零，不访问麦克风，不改系统音量。

### RTSP 延迟与稳定性

发布端向 320×180、24 帧/秒的每一帧写入同机毫秒时间码，经 FFmpeg、MediaMTX、桌面解码器与 HLS，到达两种观测点。NSH 截图以调用前后的时钟给出延迟区间，独立观察器在取得像素后直接读取时间码。两者使用不同播放器，缓冲行为会有差异。

| 条件 | 旧版等待 3 段 | 当前等待 2 段 |
| --- | --- | --- |
| 独立观察器三轮，每轮发布至取像的延迟中位数 | 3832.5、4054.2、3840.7 ms | 2847.5、2831.6、2888.7 ms |
| NSH 同三轮首次进度推进 | 3847、4122、3852 ms | 2867、3839、3840 ms |
| 另一次 NSH 首次确认画面上界 | 4426 ms | 4514 ms |
| 该次 NSH 三张截图的发布至画面区间 | 3616–3848、3740–3956、3766–3981 ms | 3667–3918、3812–4027、3809–4009 ms |

在交替运行的三组中，独立观察器共解出 640 帧。两段方案的可取像时间提前约一秒，宿主仍可能自行等待下一段。NSH 截图未显示稳定的延迟下降。再次启用严格像素检查后，两段方案的首次确认上界为 3203 ms，三张截图区间为 2158–2412、2552–2758 和 2538–2759 ms，可见不同启动间的波动。复测停推后显示中断，恢复发布后点击重连，首连和重连至 onLoad 分别为 2641 和 2614 ms。另测匿名拒绝、授权播放、切源、主动停止和关闭窗口，连接数依次为 2、1、2、1、2、1。

### 持续播放与释放

`--minutes` 接受 3 到 180 的整数，默认 3。以下为本轮单次读数。CPU 和内存取宿主每秒日志，不含 FFmpeg、Node 或系统媒体服务。

| 过程 | 宿主 CPU 均值 / 峰值 | 内存峰值 / 停止后 | 检查结果 |
| --- | --- | --- | --- |
| 15 分钟连续播放 | 2.38% / 18% | 97.6 / 49.2 MB | 900.089 秒内播放至 900 秒，450 次采样无停滞、无缓冲指示，退出缓存 0 字节 |
| 十轮 MKV、音轨、MP3、HLS、停止重开 | 8.85% / 19% | 63.5 / 58.4 MB | 36.5 秒，退出缓存 0 字节 |

每两秒采样一次进度与缓冲指示，无法排除采样间隔内的短暂卡顿。还需实机检查显示器出光和扬声器出声之间的偏差、实际摄像头传感器到显示器的延迟、弱网与公网抖动、实体显示器切换及多小时播放。Windows、Linux 仍需分平台复测。
