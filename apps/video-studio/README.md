# Maomi Player

打包版可直接打开。源码版需要 NSH 0.11.1、Rust 和 Cargo，首次启动会编译本地文件模块和原生宿主。在仓库根目录运行

```sh
nsh run apps/video-studio
```

单击画面播放或暂停，双击切换全屏。悬停进度条查看时间，拖动后松开定位。播放中停下鼠标，控制栏会自动淡出。移回画面即可恢复。点「倍速」选择 0.5× 到 2×。点循环图标可重复播放当前片段。

点「天空开始变亮」跳到样片第 2 秒。在画面下方发一条弹幕，或在右侧输入笔记并按 Enter。进度条上的白色刻度对应笔记时间。切到「弹幕列表」或「片段笔记」，点击条目回看，点「×」删除，点复制图标复制当前列表。窄窗口将侧栏移到画面下方。

弹幕按媒体时间显示。点弹幕设置选择颜色、顶部固定或滚动，也可以调节不透明度。系统开启减少动态效果时固定显示。弹幕和笔记只存在本机内存中，不会上传。

- 默认打开随应用打包的[六秒无声样片](../../docs/local-video.md)。NSH 要求媒体资产位于独立工程目录中，因此 [dawn.mp4](dawn.mp4) 与原样片内容相同。
- 点「打开文件」选择视频，或把文件拖入播放区。单独输入未经授权的本地路径时，需要先选择文件。播放本地 M3U 时请将列表和引用的文件一起拖入。
- 输入 HTTP(S) 媒体直链，按 Enter 或点「载入」。也可直接点「在线 HLS」试播 [Apple Bip Bop](https://developer.apple.com/streaming/examples/advanced-stream-hevc.html)，或点「在线 MP4」试播 [MDN Flower](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video)。只有点击后才会连接相应的样片服务器。若地址跳转到了网页，请换用有效的播放列表直链。
- 独立播放器打开新片源后自动播放，初始日出样片保持暂停。默认静音。空格播放或暂停，左右键跳转 5 秒，上下键调音量。M 切换静音，D 切换弹幕，W 切换窗口内宽屏，F 切换系统全屏，Esc 退出当前模式。编辑文字时保留输入框的快捷键。
- 弹幕、笔记和草稿按当前列表的条目保存在内存中，停止、重连、切换音轨或折叠面板会保留。重新打开文件、替换列表或退出前，请复制需要的内容。直播、加载中和不可定位的媒体不支持打点。

## 使用 FFmpeg

普通应用使用宿主解码器。要用本地多轨 MKV、RTSP 或其他需要转码的片源，请将 Node.js、nsh、ffmpeg 和 ffprobe 加入 PATH，再通过[独立宿主](../../examples/video/Player.tsx)启动同一个界面。

```sh
node examples/video/launch.mjs run Player.tsx
node examples/video/launch.mjs --fixtures run Player.tsx
```

第二条命令额外生成本地测试媒体。选择 MKV 后切换音轨和中英文字幕，再试 M3U 中的失效条目和恢复。仅使用已获授权的可信片源。查看[格式兼容性、授权与缓存释放](../../docs/video-studio.md)。

## 复用与验证

[本地文件模块](native/src/lib.rs)先通过 NSH 的文件授权检查，再为原生视频控件创建临时播放路径。只向控件开放应用缓存下的 `playback` 目录。同一磁盘优先用硬链接。跨磁盘或不支持硬链接时在后台复制文件，需预留相应空间。停止、换片或卸载时释放临时文件。原文件保持不变。

[播放器](Player.tsx) 和 Gallery 共用 [useMediaDesk](../../cases/media-desk.tsx) 管理片源、清单请求和解码器。[画面和控制栏](Stage.tsx) 与[笔记和弹幕面板](Review.tsx) 共享同一个播放进度。`VideoTimeline` 和 `Danmaku` 可从 `maomi-ui-video` 单独导入，见[组件示例](../../docs/video-studio.md)。

```sh
nsh test apps/video-studio/App.tsx < apps/video-studio/headless.steps
nsh test --target macos --headless apps/video-studio/App.tsx < apps/video-studio/smoke.steps
nsh test --target macos --headless apps/video-studio/App.tsx < apps/video-studio/controls.steps
node examples/video/launch.mjs --player
node examples/video/launch.mjs --fixtures test --target macos --headless Player.tsx < examples/video/playback.steps
```

第一条使用隔离剪贴板，其余命令需要原生解码器。`controls.steps` 检查拖动定位、弹幕回看、倍速、自动隐藏、宽屏、全屏和单片循环。`--player` 在 macOS 上用 FFmpeg 生成测试素材，实际运行普通 Player，检查未授权路径、拖放、重播、HTTP 404、HLS 主清单和 MP4 的播放进度。最后一条单独测试 FFmpeg 解码模式。命令中的输入重定向适用于 macOS、Linux 及 Windows cmd。在 PowerShell 中用 `Get-Content -Raw apps/video-studio/smoke.steps | nsh test --target windows --headless apps/video-studio/App.tsx`。
