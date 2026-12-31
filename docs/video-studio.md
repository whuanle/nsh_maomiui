# 桌面播放器

仓库根目录运行 `nsh run cases/video-studio-case.tsx`。保留[六秒无声样片](local-video.md)。用“打开文件”授权本地文件，拖入媒体或播放列表，也可直接输入媒体地址。播放默认静音，音量滑条和静音独立。空格播放或暂停，Alt + 左右键前后五秒，Alt + M 切换静音，Alt + Enter 切换当前窗口的全屏模式。输入框编辑时不接管快捷键。

## 多轨 MKV 与 RTSP

桌面机上先确保 Node、NSH 0.11.1、ffmpeg 和 ffprobe 都在 PATH。下列两种启动方式只给[独立示例](../examples/video)启用外部解码。

```sh
node examples/video/launch.mjs
node examples/video/launch.mjs --fixtures
```

第二条命令生成 16 秒测试图、330 Hz 和 660 Hz 测试音、两条文字字幕、MP3、WebVTT 和两类播放列表，退出后清理。点击 MKV，选择 zho 字幕，播放并跳转。点击 High 音轨，等播放器切源后检查时间，再选 eng 字幕或点 WebVTT 载入外挂字幕。点击 M3U 后可依次体验有效 MP3、缺失地址和 HLS 点播。失效项保留在列表中，可重试或跳至下一项。

- NSH 的 VideoRef 只暴露 seek，没有轨道枚举或切换接口。示例用 ffprobe 列出本机 MKV、WebM 和 AVI 的音轨及字幕编号、语言、名称和默认标记（★）。换音轨时卸载旧播放器，仅映射所选音轨。AAC 音轨与 H.264 视频流直接复制，其他编码转成 AAC 和 H.264。新文件就绪后恢复时间及暂停状态。大文件转换需要等待和临时磁盘空间，当前没有无缝切换或硬解承诺。
- RTSP 使用 FFmpeg TCP 拉流并转换为本机 HLS，三个约一秒的片段就绪后交给宿主。断流时旧连接停止，点击“重新连接”建立新流。直播隐藏跳转和倍速。桌面宿主仍须支持 HLS。独立示例在 127.0.0.1 随机端口以随机路径提供本次生成的媒体，GET 和 HEAD 仅限指定格式的静态文件。切源或停止后，独立解码器等写入进程退出，再通过同一随机路径发出 DELETE。服务只允许按生成的编号清理那次转码的输出与分段，不能指定任意路径、输入文件或内置样片。退出启动器时再清理整个临时目录。请仅访问可信片源。RTSP 地址不显示在列表或播放器错误中，但系统进程检查工具可能读到 FFmpeg 参数。带密码的设备建议使用授权的临时转发地址。
- 核心和组件包不需要进程权限。普通工程自行传入实现了 `MediaDecoder` 的适配器，参考 [MediaDesk](../cases/media-desk.tsx) 和 [decoder.ts](../examples/video/decoder.ts)。open 返回释放函数，切源、停止和卸载都调用。捕获的旧请求和异步字幕若晚于下次选源返回，会被忽略。

## 可复用格式处理

从 `maomi-ui-video` 导入 `mediaPath`、`mediaItem`、`parseMediaPlaylist`、`parseSubtitles` 与 `subtitleAt`。普通 M3U 最多 1,000 项、2 Mi 个字符，按原列表 URL 解析相对路径、EXTINF 标题与正时长。网络列表禁止指向 file URL 和 Windows 路径。HLS 识别 EXT-X 标签，整份清单只生成一个播放项。字幕限制为 4 Mi 个字符，支持 UTF-8 SRT、WebVTT、标准 ASS Dialogue 文本，忽略富样式和绘图。时间单位为秒，区间左闭右开，正偏移推迟显示，重叠时优先最近开始的一条。

```ts
import { parseMediaPlaylist, parseSubtitles, subtitleAt } from "maomi-ui-video";
const list = parseMediaPlaylist("#EXTM3U\n#EXTINF:12,示例\nclip.mp4", "/demo/index.m3u");
const cues = parseSubtitles("1\n00:00:00,100 --> 00:00:02,000\n早上好");
const caption = subtitleAt(cues, 1.0, 0.5);
```

## 复测

```sh
nsh test tests/video.test.tsx tests/video-studio.test.tsx
nsh test --target macos --headless tests/video.test.tsx tests/video-studio.test.tsx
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

表中载入时间是发起至 onLoad 的单次测量。隐藏窗口截图未包含系统视频图层。首帧实际显示、声音输出、音画同步和数小时播放仍需实屏验证。回环服务器的鉴权和切源结果也不能替代实际摄像头的直播延迟与设备兼容性测试。
