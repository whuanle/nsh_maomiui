# Maomi Player

在仓库根目录用 NSH 0.11.1 打开带时间笔记的播放器。

```sh
nsh run apps/video-studio
```

点「天空开始变亮」跳到样片第 2 秒。输入一条笔记，按 Enter 或点击标记按钮。点笔记可重新定位，点「×」删除，点「复制全部」复制按时间排列的纯文本。窗口较窄时，笔记排在播放区下方。全屏会暂时收起笔记。

- 默认打开随应用打包的[六秒无声样片](../../docs/local-video.md)。NSH 要求媒体资产位于独立工程目录中，因此 [dawn.mp4](dawn.mp4) 与原样片内容相同。
- 选择本地文件，拖入 M3U 和对应文件，或输入 HTTP(S) 地址。空格播放或暂停，Alt + 左右键跳转 5 秒，Alt + M 切换静音，Alt + Enter 切换全屏。默认静音。
- 笔记和草稿按当前列表的条目保存在内存中，停止、重连、切换音轨或折叠面板会保留。重新打开文件、替换列表或退出前，请复制需要的内容。直播、加载中和不可定位的媒体不支持打点。

## 使用 FFmpeg

普通应用使用宿主解码器。要用本地多轨 MKV、RTSP 或其他需要转码的片源，请将 Node.js、nsh、ffmpeg 和 ffprobe 加入 PATH，再通过[独立宿主](../../examples/video/Player.tsx)启动同一个界面。

```sh
node examples/video/launch.mjs run Player.tsx
node examples/video/launch.mjs --fixtures run Player.tsx
```

第二条命令额外生成本地测试媒体。选择 MKV 后切换音轨和中英文字幕，再试 M3U 中的失效条目和恢复。仅使用已获授权的可信片源。查看[格式兼容性、授权与缓存释放](../../docs/video-studio.md)。

## 复用与验证

[播放器](Player.tsx) 通过 [MediaDesk](../../cases/media-desk.tsx) 的可选 `onPlayback` 读取当前条目、位置、全屏和可定位状态，并调用同一播放器的 `seek`。Gallery、旧版回归入口与独立应用复用一套媒体和请求生命周期。

```sh
nsh test apps/video-studio/App.tsx < apps/video-studio/headless.steps
nsh test --target macos --headless apps/video-studio/App.tsx < apps/video-studio/smoke.steps
node examples/video/launch.mjs --fixtures test --target macos --headless Player.tsx < examples/video/playback.steps
```

第一条使用隔离剪贴板，后两条需要原生解码器。命令中的输入重定向适用于 macOS、Linux 及 Windows cmd。在 PowerShell 中用 `Get-Content -Raw apps/video-studio/smoke.steps | nsh test --target windows --headless apps/video-studio/App.tsx`。
