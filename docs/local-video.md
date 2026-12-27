# 本地视频与失败恢复

运行 `nsh run cases/video-case.tsx`。案例加载一段随仓库提供的无声日出动画（H.264、640 × 360、24 帧/秒、6 秒）。片源用 FFmpeg 的渐变和几何函数生成，海报截自第 3 秒。运行不需要网络或 FFmpeg。

1. 看到时长后按“播放”，观察太阳升起。按“暂停”，时间应停住。
2. 按“从中点播放”，播放器跳到第 3 秒并开始播放。结束时按钮变为“重播”。NSH 0.8.1 的 Windows 宿主暂停时单独 `seek(3)` 可能仍显示旧帧，所以这里明确继续播放。先显示目标时间，随后按宿主进度回调校正。
3. 播放时选“测试无效片源”，案例会尝试把 PNG 当作视频解码。预期显示“视频无法播放”和静帧。Windows 日志会包含该片源的格式错误。按“重新加载原片”以新的暂停状态挂载。
4. “仅看静帧”卸载播放器。重新启用时保留片源选择，若上次选择了无效片源，按“重新加载原片”恢复。

## 接入应用

按[按需添加扩展](./packaging.md#按需添加扩展)安装 `maomi-ui-video`，Windows 裁剪宿主需包含 `media`。将 `cases/media` 里的 MP4 和 PNG 放到组件旁边。导入的 MP4 是 URL，海报使用图片的 `.url`。

```tsx
import { signal } from "nsh";
import { Button, Image, View } from "maomi-ui";
import { Video } from "maomi-ui-video";
import clip from "./dawn.mp4";
import still from "./dawn.png";

export function Movie() {
  const retry = signal(0);
  return (
    <Video src={clip} accessibilityLabel="山间日出" controls paused muted poster={still.url}
      style={{ width: "100%", aspectRatio: 16 / 9 }} retryKey={retry()}
      fallback={<View>
        <Image src={still} alt="山间日出静帧" style={{ width: "100%" }} aspectRatio={16 / 9} />
        <Button label="重试" onPress={() => retry.update(n => n + 1)} />
      </View>} />
  );
}
```

传入 `fallback` 后，空地址、宿主不可用或解码失败时显示后备内容。换片或改变 `retryKey` 会重建播放器。解码失败仍触发 `onError`。省略 `fallback` 时由应用管理错误和重试。

[工作台与独立窗口共用的播放器](../cases/video.tsx)将视频和外部按钮一起放进 `PlatformGate`。每次选片或重试都更新 `resourceKey`，一并重置进度、时长和播放状态。通过 `VideoRef.seek(seconds)` 跳转，使用 `onProgress` 的 `currentTime` 校准显示。

Web 部署时，视频服务器应支持 HTTP 范围请求。可在浏览器网络面板确认带 `Range` 的请求收到 `206 Partial Content`。实测同一段 MP4 在只返回整文件的静态服务器上点击「从中点播放」会从头开始。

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
