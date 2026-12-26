# 本地视频与失败恢复

运行 `nsh run cases/video-case.tsx`。案例加载一段随仓库提供的无声日出动画（H.264、640 × 360、24 帧/秒、6 秒）。片源用 FFmpeg 的渐变和几何函数生成，海报截自第 3 秒。运行不需要网络或 FFmpeg。

1. 看到时长后按“播放”，观察太阳升起。按“暂停”，时间应停住。
2. 按“从中点播放”，播放器跳到第 3 秒并开始播放。结束时按钮变为“重播”。NSH 0.8.1 的 Windows 宿主暂停时单独 `seek(3)` 可能仍显示旧帧，所以这里明确继续播放。先显示目标时间，随后按宿主进度回调校正。
3. 播放时选“测试无效片源”，案例会尝试把 PNG 当作视频解码。预期显示“视频无法播放”和静帧。Windows 日志会包含该片源的格式错误。按“重新加载原片”以新的暂停状态挂载。
4. “仅看静帧”卸载播放器。重新启用时保留片源选择，若上次选择了无效片源，按“重新加载原片”恢复。

[示例代码](../cases/video-case.tsx)将一次播放的状态放在 Player 内部。每次选片或重试都更新 PlatformGate 的 `resourceKey`。旧视图的回调在卸载后失效，不能修改新播放器。重用到自己的项目时，把 MP4 和 PNG 放入应用目录，从 `maomi-ui-video` 导入 Video、VideoRef 和 canMountVideo，从 `maomi-ui/platform` 导入 PlatformGate，使用 `feature={canMountVideo}`。视频文件导入结果是 URL，图片用于 `poster` 时取 `.url`。

## 验证

在 PowerShell 7 中依次运行。每条截图命令使用同一工作区的 NSH 驱动，分开执行可避免临时入口相互覆盖。

```powershell
nsh test tests/video.test.tsx
nsh test tests/video.test.tsx --target windows
nsh test tests/video.test.tsx --target web
./scripts/check-video-frame.ps1 -Target windows
./scripts/check-video-frame.ps1 -Target web
```

Headless 只验证挂载、禁用、片源选择和重新创建。[实际播放测试](../tests/video.test.tsx)在 Windows 和 Web 读取解码尺寸、时长、进度、结束和错误状态。Web 宿主可能在开始播放前移除原生海报，因此示例在首次播放前显式显示静帧。

[画面检查](../scripts/check-video-frame.ps1)从中点播放到结束，要求历时 2.5 至 5 秒。它分别在海报和末帧太阳所在位置采样九点，各至少匹配八点，且两张图的网格采样须有明显变化。随后重播并暂停，间隔 800 毫秒检查视频区的 741 个采样点，颜色应保持不变。更换片源后也需更新取样位置和时间范围。

系统或浏览器需要能解码 H.264。当前验证未覆盖声音、网络缓冲、移动设备、系统音频焦点或解码器的长时间资源占用。
