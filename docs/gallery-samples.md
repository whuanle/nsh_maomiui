# Gallery 交互示例

在仓库根目录运行以下命令。每个独立入口只引用同名的示例模块。复制到另一个 NSH 工程时，保留两个 TSX 文件的相对路径，使用工程的主题令牌并安装 `maomi-ui`。这两个示例均使用包的公开入口，断网也能操作。

```sh
nsh run cases/experimental-gallery-case.tsx
nsh run cases/native-gallery-case.tsx
```

## 状态卡片

`cases/experimental-gallery.tsx` 导出 `ExperimentalGallery`。在 `lab-carousel` 用翻页键、数字分页或拖动选择卡片。每张卡片独立保存颜色和表情。点击预设色，或在调色板中拖动饱和度、明度、色相和透明度，亦可提交十六进制色值。锁定颜色可检查禁用态。屏幕取色由宿主提供，仅在 macOS 和支持 EyeDropper 的浏览器启用。

`lab-dock` 支持拖动分隔线、合并标签、分栏和重置。容器宽度不足 590 点时自动合并。打开表情库，搜索 cat，选择表情后查看 `lab-value`。表情来自 `maomi-ui/emoji`，调色板、停靠区和整套轮播来自 `maomi-ui/experimental`。

## 桌面阅读器

`cases/native-gallery.tsx` 导出 `NativeGallery`，平台控件由 `maomi-ui/platform` 提供。在 `native-stack` 滚动章节，`native-scrollbar`、进度百分比和顶部、末尾按钮连接同一个列表。选择章节、添加书签、打开书签页并返回。移除最后一个书签可以查看空状态。

桌面宿主可以从 `native-host` 点击独立打开，拖动新窗口的 `native-title` 标题栏，切换章节，再关闭窗口。页内阅读器保留书签和章节。离开整个页面会销毁该页的窗口管理器及独立窗口。没有原生窗口的宿主保留嵌入阅读器。

`native-menu` 在 Windows 和 Linux 显示内嵌菜单栏。独立示例在应用入口注册菜单，嵌入时沿用所属应用的菜单。macOS 使用系统菜单栏。桌面宿主另有操作菜单，可直接切换当前章节的书签。

## 验收

```sh
nsh check
node scripts/check-layers.mjs
nsh test tests/gallery-samples.test.tsx
nsh test --target macos --headless tests/gallery-samples.test.tsx
```

无头引擎和 macOS 隐藏窗口测试均覆盖换色、表情、轮播、窄窗口、书签、导航、滚动条及页面卸载。支持独立窗口时还验证关闭后回嵌、离开页面销毁窗口和再次使用相同窗口 ID。系统取色面板需要人工操作。模拟 Windows 的无头引擎不能证明 Windows 原生菜单的行为。
