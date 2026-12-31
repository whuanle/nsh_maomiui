# 桌面播放器

仓库根目录运行 `nsh run cases/video-studio-case.tsx`。保留[六秒无声样片](local-video.md)。用“打开文件”授权本地文件，拖入媒体或播放列表，也可直接输入媒体地址。播放默认静音，音量滑条和静音独立。空格播放或暂停，Alt + 左右键前后五秒，Alt + M 切换静音，Alt + Enter 切换当前窗口的全屏模式。输入框编辑时不接管快捷键。

## 多轨 MKV 与 RTSP

桌面机上先确保 Node、NSH 0.11.1、ffmpeg 和 ffprobe 都在 PATH。下列两种启动方式只给[独立示例](../examples/video)启用外部解码。

```sh
node examples/video/launch.mjs
node examples/video/launch.mjs --fixtures
```

第二条命令生成 16 秒测试图、330 Hz 和 660 Hz 测试音、两条文字字幕、MP3、WebVTT 和两类播放列表，退出后清理。点击 MKV，选择 zho 字幕，播放并跳转。点击 High 音轨，等播放器切源后检查时间，再选 eng 字幕或点 WebVTT 载入外挂字幕。点击 M3U 后可依次体验有效 MP3、缺失地址和 HLS 点播。失效项保留在列表中，可重试或跳至下一项。

- NSH 的 VideoRef 只暴露 seek，没有轨道枚举或切换接口。示例用 ffprobe 列出本机 MKV 的音轨及字幕编号、语言、名称和默认标记（★）。换音轨时卸载旧播放器，仅映射所选音轨并转换成 AAC，H.264 视频流直接复制，其他视频转为 H.264。新文件就绪后恢复时间及暂停状态。大文件转换需要等待和临时磁盘空间，当前没有无缝切换或硬解承诺。
- RTSP 使用 FFmpeg TCP 拉流并转换为本机 HLS，三个约一秒的片段就绪后交给宿主。断流时旧连接停止，点击“重新连接”建立新流。直播隐藏跳转和倍速。桌面宿主仍须支持 HLS。独立示例在 127.0.0.1 随机端口以随机路径提供本次生成的媒体，只接受静态 GET 和 HEAD 请求。临时文件在启动器退出时清理。请仅访问可信片源。RTSP 地址不显示在列表或播放器错误中，但系统进程检查工具可能读到 FFmpeg 参数。带密码的设备建议使用授权的临时转发地址。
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
# 另需 MediaMTX 1.23.0，使用本机 127.0.0.1:28554
node examples/video/rtsp.mjs
```

| 片源 | macOS 27.3.1 arm64，AppKit，NSH 0.11.1 | 其他宿主 |
| --- | --- | --- |
| H.264 MP4 | 本地播放、暂停、跳转、结束及错误恢复通过 | 原有 Windows 与 Web 检查见样片文档 |
| MKV，H.264 + 2 × AAC + 2 × SubRip | FFmpeg 9.1 转换，16 秒样片载入 332 ms，跳到 8 秒后换轨到 9 秒，中文、英文和外挂 WebVTT 随进度显示 | 需安装工具，Windows / Linux 待实测 |
| MP3 | 本地 M3U 拖入后识别时长，回环 HTTP 播放进度实测，16 秒素材载入 142 ms | 待实测 |
| 在线 M3U 与 HLS 点播 | 相对路径、404 提示、向后选集恢复，HLS 播放进度推进 | 依赖系统 HLS 解码 |
| RTSP，H.264 + AAC | 本地 MediaMTX 直播首次载入 4,020 ms，停推后显示断流，恢复后 4,019 ms 重新载入。停止后检查连接只剩发布端。NSH 进程约 39 至 81 MB，期间 CPU 峰值 20%，不含转码器 | 需额外解码与宿主 HLS 支持，Windows 待实测 |
| MOV、WebM、AVI、FLAC、WAV | 按宿主能力尝试，未实测 | 未实测 |

上述载入时间是发起至 onLoad 的单次测量。隐藏 AppKit 窗口的进程内截图未包含系统视频图层，测试检查了加载、时间推进、字幕和轨道选择。仍需实屏检查首帧、声音输出、音画同步和长时间资源占用，另需授权摄像头复测设备认证与实际直播延迟。
