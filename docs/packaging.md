# Maomi UI 预览版安装与迁移

## 从 crates.io 安装

使用 NSH 0.11.1 或更高版本。已有应用时，进入 `nsh.json` 所在目录。新项目先运行 `nsh init Counter --template ts`，再进入 `Counter` 目录。执行以下命令安装[主包预览版](https://crates.io/crates/maomi-ui/0.1.0-preview.6)。

```sh
nsh add maomi-ui@=0.1.0-preview.6
```

`nsh add` 将版本写入 `nsh.json`，并在 `nsh.lock` 中记录来源和校验值。若之前使用本地包，请确认 `dependencies` 中的主包已改为 `"maomi-ui": "=0.1.0-preview.6"`，没有旧的 `path`。运行 `nsh check` 后，在 `nsh.lock` 中确认 `maomi-ui` 的 `source` 为 `crates.io`。

### 配置应用主题

把主包里的 `theme.json` 复制到应用的 `nsh.json` 旁边。以下命令适用于新项目。已有主题时保留原文件，对照包内的 `cssVars.theme`、`cssVars.light` 和 `cssVars.dark`，补齐应用主题缺少的变量。

**PowerShell**

```powershell
$nshHome = if ($env:NSH_HOME) { $env:NSH_HOME } else { Join-Path $HOME '.nsh' }
if (!(Test-Path ./theme.json)) {
  Copy-Item "$nshHome/nshms/maomi-ui/0.1.0-preview.6/theme.json" ./theme.json
}
```

**macOS / Linux**

```sh
test -e theme.json || cp "${NSH_HOME:-$HOME/.nsh}/nshms/maomi-ui/0.1.0-preview.6/theme.json" ./theme.json
```

在 `nsh.json` 顶层添加 `"theme": "theme.json"`。下面是新建的 `Counter` 应用配置。已有项目只需合并 `theme` 和 `dependencies`，保留原有应用标识、入口和其他依赖。

```json
{
  "name": "Counter",
  "id": "com.example.counter",
  "version": "1.0.0",
  "build": 1,
  "dependencies": {
    "maomi-ui": "=0.1.0-preview.6"
  },
  "theme": "theme.json"
}
```

### 在 App.tsx 中引入组件

将新项目的 `App.tsx` 替换为以下代码。`Button`、`Text` 和 `ThemeProvider` 从主入口导入，窗口从 `maomi-ui/platform` 导入。这个子入口随主包安装。

```tsx
import { mount, signal, View } from "nsh";
import { Button, Text, ThemeProvider } from "maomi-ui";
import { Window } from "maomi-ui/platform";

mount(() => {
  const count = signal(0);
  return (
    <ThemeProvider>
      <Window id="main">
        <View class="flex-1 items-center justify-center gap-4">
          <Text>{String(count())}</Text>
          <Button label="Tap" onPress={() => count.update(n => n + 1)} />
        </View>
      </Window>
    </ThemeProvider>
  );
});
```

```sh
nsh check
nsh run
```

窗口初始显示数字 0。点两次 **Tap**，数字变成 2。用 NSH 0.11.1 的 TSX 模板创建项目时，还可以运行 `nsh test`，让生成的 `App.test.tsx` 验证这两次点击。

Maomi UI 的自有代码采用 MIT 许可。主包的 JPEG 编码器还包含 BSD-3-Clause 代码，版权声明见包内的 `THIRD-PARTY-NOTICES.txt`。

## 生成并运行本地源码包

本地源码包通过路径加载 TSX 源码。以下命令使用 Windows 版 NSH 0.11.1 和 PowerShell 7。

从源码仓库根目录执行以下命令。已有 ZIP 可直接展开。请使用仓库外的新目录，避免根项目同时发现两份测试。

```powershell
./scripts/verify-package.ps1 -Targets headless,windows,web
$starter = Join-Path ([IO.Path]::GetTempPath()) ("maomi-starter-" + [guid]::NewGuid())
Expand-Archive -LiteralPath output/verification/package/maomi-ui-0.1.0-preview.6.zip -DestinationPath $starter
Set-Location "$starter/consumer"
nsh check
nsh build --release
nsh test
nsh run
```

省略 `-Targets` 时只跑 Headless。Web 后端需要本机 Chrome、Edge 或 Chromium。脚本用白名单打包，在临时目录解压，用消费者自己的 `nsh.json`、`tsconfig.json` 和 `theme.json` 重新检查类型、读取生成的 `nsh.lock`、构建并测试。仓库内的 `examples/consumer/consumer.spec.tsx` 在包内命名为 `consumer.test.tsx`。只有全部指定目标通过才写出 ZIP 和含 SHA-256 的 `summary.json`。每轮开始会清理 `output/verification/package` 中本脚本的旧产物，失败时可查当轮日志和 JUnit。

## 九包离线合集

使用 PowerShell 7 在仓库根目录执行以下命令。可选参数 `-OutputDirectory` 指定一个尚未创建的目录，便于保留其他轮次的报告。

```powershell
./scripts/verify-package.ps1 -Extensions -Targets headless,windows,web
$dest = Join-Path ([IO.Path]::GetTempPath()) ("maomi-suite-" + [guid]::NewGuid())
Expand-Archive output/verification/package/maomi-ui-suite-0.1.0-preview.6.zip -DestinationPath $dest
Set-Location "$dest/tools"
nsh check
nsh run
```

合集只用于分发，应用依赖仍按包声明。`consumer` 只使用主包，`tools` 使用主包和设计集，演示桌面工具、液态玻璃与淡入淡出。已有应用按需要复制同级的包目录并合并主题。单包版本和 ZIP 校验值见 `packages.json`，合集自身的校验值见归档旁的 `suite.json`。兼容版单独提供。

## 选择入口

安装主包后即可在 TSX 中使用以下路径，无需逐个安装子入口。使用旧的本地源码包时，请先检查包内 `nsh.json` 的 `exports`，缺少入口时重新生成完整副本。

| 导入路径 | 典型用途 |
| --- | --- |
| `maomi-ui/app` | 用 `defineModule` 注册页面和服务，交给 `ApplicationProvider` 装配 |
| `maomi-ui/runtime` | 在无窗口环境创建路由、服务作用域、任务和运行时，调用方负责释放 |
| `maomi-ui/platform` | 创建平台服务，访问通知、窗口、托盘等宿主能力 |
| `maomi-ui/experimental` | 试用 DockArea 等实验组件 |
| `maomi-ui/emoji` | 使用随主包提供的表情选择器 |

例如在测试中注入内存存储，页面可以直接使用 `usePersistentState`。省略 `storage` 时使用 NSH Storage。

```tsx
import { mount } from "nsh";
import { Button, usePersistentState } from "maomi-ui";
import { ApplicationProvider, createApplication, defineModule, PlatformServicesProvider } from "maomi-ui/app";
import { createPlatformServices, WindowAdapter } from "maomi-ui/platform";

function Counter() {
  const count = usePersistentState("counter", 0);
  return <Button label={String(count.value())} disabled={!count.ready()}
    onPress={() => count.update(value => value + 1)} />;
}

mount(() => {
  const values = new Map<string, string>();
  const services = createPlatformServices({
    storage: {
      async getItem(key) { return values.get(key) ?? null; },
      async setItem(key, value) { values.set(key, value); },
      async removeItem(key) { values.delete(key); },
    },
  });
  const counter = defineModule({
    name: "counter", routes: { home: "/" }, pages: { home: Counter },
  });
  const app = createApplication({ modules: [counter], initial: "/" });
  return (
    <PlatformServicesProvider services={services}>
      <WindowAdapter id="main">
        <ApplicationProvider app={app} />
      </WindowAdapter>
    </PlatformServicesProvider>
  );
});
```

省略 `ApplicationProvider` 的子节点时，它会用 `app.router` 和 `app.pages` 渲染默认路由视图。需要显式管理多个窗口时，把窗口树放进 `ApplicationProvider`，由 `WindowManagerProvider` 管理额外窗口。窗口必须独立显示时，可以在 `defineWindow` 或打开选项中指定 `requireNative: true`，捕获 `UnsupportedWindowError` 后由业务选择替代操作。默认在缺少独立窗口能力时使用 Dialog。[多窗口示例](../tests/window-runtime.fixture.tsx)

在 `PlatformServicesProvider` 的子组件中创建依赖存储的窗口管理器或调用通知 Hook。通过 `maomi-ui/runtime` 单独调用 `createPersistentState` 时，需显式传入 `{ storage }`。使用 `createRuntime` 时在拥有者结束时调用 `dispose()`，使用 `ApplicationProvider` 时由组件卸载触发清理。[分层与生命周期](adr/006-application-framework-layers.md)

## 用本地 ZIP 接入已有项目

解压目录中的 `maomi-ui` 与 `consumer` 并列。保留包内全部源文件，将 `consumer/theme.json` 复制或合并到应用中，在应用的 `nsh.json` 中合并以下字段。依赖路径相对于该清单。保留版本号前的等号以精确匹配预览版本。

```json
{
  "theme": "theme.json",
  "dependencies": {
    "maomi-ui": { "version": "=0.1.0-preview.6", "path": "../maomi-ui" }
  }
}
```

在消费者目录运行 `nsh run Minimal.tsx`。下面的最小窗口每次点击递增一次计数。

```tsx
import { mount, signal } from "nsh";
import { Button } from "maomi-ui";
import { Window } from "maomi-ui/platform";

mount(() => {
  const count = signal(0);
  return (
    <Window id="main">
      <Button label={`点击 ${count()}`} onPress={() => count.update(n => n + 1)} />
    </Window>
  );
});
```

压缩包里的 `Minimal.tsx` 还演示了从同目录的 `mac.styles.ts` 导入样式。把 `<ThemeProvider components={macStyles}>` 放在所有窗口外即可统一应用，也可以只包住某个页面。样式文件导出满足 `ComponentStyles` 类型的对象，例如 `{ Button: { class: "rounded-lg", labelClass: "font-semibold" } }`。

## Tailwind CSS

先选组件支持的预设，再用工具类调整单个部位。下面的输入框用主题紫色浅底，标签单独加粗，字数放在右下角。

```tsx
import { TextField, type ComponentColor, type FieldVariant } from "maomi-ui";

const color: ComponentColor = "purple";
const variant: FieldVariant = "filled";
<TextField label="项目名称" color={color} variant={variant} size="large"
  maxLength={40} showCount class="rounded-xl px-4"
  labelClass="font-bold" countClass="text-muted-foreground" />
```

- `ComponentColor` 支持 `default`、`primary`、`danger`、`red`、`volcano`、`orange`、`gold`、`yellow`、`lime`、`green`、`cyan`、`blue`、`geekblue`、`purple`、`magenta`、`pink`。前 3 项读取主题色，其余预设在高对比度模式下使用主色。
- `FieldVariant` 适用于输入、选择和日期控件，支持 `outlined`、`filled`、`borderless`、`underlined`。`ChoiceVariant` 用于复选和单选，支持 `default`、`solid`、`outlined`、`filled`。
- 其他变体由组件用途决定。例如 `Progress` 可选 `line` 或 `steps`，`Table` 可选 `plain`、`striped` 或 `bordered`，`Tabs` 可选 `segmented`、`line`、`solid` 或 `filled`。用 `TableProps["variant"]` 等属性类型约束配置值。

`maomi-ui` 主入口的组件都接受 `class` 和 `classList`。直接在 TSX 中写 NSH 支持的 Tailwind 工具类，无需安装 Tailwind CLI。使用 `class`，不要写 React 的 `className`。任意 CSS 选择器、外部 `.css` 文件和浏览器插件不在本接口的支持范围内。

```tsx
import { signal } from "nsh";
import { Button, Select, View } from "maomi-ui";

function Shipping() {
  const express = signal(false);
  return (
    <View class="gap-3 p-4">
      <Button label={express() ? "已选加急" : "加急配送"}
        selected={express()}
        class="h-10 rounded-full border-0 bg-indigo-600 px-6 hover:bg-indigo-700 active:bg-indigo-800"
        classList={{ "bg-emerald-700 hover:bg-emerald-800": express() }}
        labelClass="font-bold text-white"
        onPress={() => express.set(!express())} />
      <Select defaultValue="am" accessibilityLabel="送达时间"
        items={[{ value: "am", title: "上午" }, { value: "pm", title: "下午" }]}
        triggerClass="rounded-xl border-indigo-400"
        labelClass="font-bold" popupClass="rounded-xl" itemClass="h-10" />
    </View>
  );
}
```

`class` 作用于主控件。带校验信息的输入框会把类交给输入控件，弹层组件会把类交给弹出的面板。子元素有独立样式，修改按钮文字时应传 `labelClass`。以下是常用部位，完整属性可以在编辑器中查看组件 Props。

| 组件 | 可单独设置的部位 |
| --- | --- |
| Button、Badge、Toggle、Link | `labelClass` |
| Checkbox、Radio、RadioGroup | `indicatorClass`、`labelClass`，RadioGroup 另有 `itemClass` |
| Switch、Slider、Progress | `trackClass`，Switch 与 Slider 有 `thumbClass`，Slider 有 `rangeClass`，Progress 有 `indicatorClass` |
| TextField、TextArea、FormField | `labelClass`，FormField 另有 `messageClass` |
| Select、DatePicker | `triggerClass`、`popupClass`、`itemClass`，DatePicker 的 `labelClass` 用于日历日期文字 |
| Combobox、NumberInput | `inputClass`，Combobox 另有 `popupClass`、`itemClass` |
| Tabs、BottomNavigation、Toolbar、Tree | `itemClass`、`labelClass` |
| Dialog | `titleClass`、`descriptionClass`、`backdropClass`、`footerClass`、`confirmButtonClass`、`cancelButtonClass` |
| Menu、ContextMenu、Popover、HoverCard | `triggerClass`，菜单另有 `itemClass`、`labelClass` |
| Table | `headerClass`、`rowClass`、`cellClass`、`labelClass` |
| Message、Notify | `labelClass` 或 `titleClass`、`descriptionClass`。通过 `useFeedback()` 调用时，选项中的 `class` 控制整张卡片 |

**覆盖规则**　Maomi 封装的控件会提高用户工具类的优先级，覆盖组件内置样式，同一属性也会覆盖传入的内联 `style`。启用的 `classList` 条目追加在 `class` 后面。状态和断点由 NSH 解析，例如 `hover:`、`disabled:`、`dark:` 和 `md:`。按钮指定 `hover:` 或 `active:` 时会接管对应的默认反馈。自定义背景时请同时考虑禁用态、深色模式和文字对比度。

**布局和原生控件**　Provider、RouterView、PlatformGate 和 WindowAdapter 仅在传入 `class` 或 `classList` 时增加内容容器。BottomNavigation 指定分项样式时使用可自定义的标签栏。View、Text 和直接导出的 NSH 组件沿用原生优先级，普通工具类低于内联 `style`，需要时可写 `h-12!`。系统窗口、托盘等由平台管理，窗口内容可通过 CustomWindow 或 WindowAdapter 设置。

## 读取窗口尺寸

从 `maomi-ui` 导入 `windowSize`、`screenSize`、`availableWidth`、`availableHeight` 和 `useWindowInfo`。宽高单位是逻辑点。窗口缩放或设备旋转时，直接在 JSX 中读取的尺寸会更新。

```tsx
import { Button, Text, useWindowInfo, View } from "maomi-ui";

function WindowTools() {
  const info = useWindowInfo();
  return (
    <View style={{ flexDirection: info.availableSize.width < 600 ? "column" : "row" }}>
      <Text>{`${info.size.width} × ${info.size.height}`}</Text>
      <If when={info.canResize}>
        <Button label="调整宽度" onPress={() => info.setSize({ width: 960 })} />
      </If>
    </View>
  );
}
```

把 `WindowTools` 放在目标窗口内部。`info.size` 表示内容区，`info.availableSize` 已扣除系统安全区。`info.screenSize` 来自当前显示器或浏览器。`info.screenSource === "viewport"` 时，宿主只提供了应用视口。桌面窗口的外框、显示器和焦点状态见 `info.state`。调用 `setSize` 可以只传宽或高，返回 `true` 表示请求已发出，实际结果从 `info.size` 读取。

## 按需添加扩展

本轮预览版的九个包均为 `0.1.0-preview.6`。八个扩展按[版本规则](16-package-api-policy.md#版本策略)精确依赖同一个主包。在线安装和本地 ZIP 使用相同的公开入口。使用 crates.io 时，先按本文开头的步骤安装主包，再按需选择以下命令。

```sh
nsh add maomi-ui-chat@=0.1.0-preview.6
nsh add maomi-ui-designs@=0.1.0-preview.6
nsh add maomi-ui-editor@=0.1.0-preview.6
nsh add maomi-ui-plot@=0.1.0-preview.6
nsh add maomi-ui-shader@=0.1.0-preview.6
nsh add maomi-ui-terminal@=0.1.0-preview.6
nsh add maomi-ui-video@=0.1.0-preview.6
nsh add maomi-ui-webview@=0.1.0-preview.6
```

| 本地包 | 工作区版本 | 入口与组件 | 宿主特性 |
| --- | --- | --- | --- |
| `maomi-ui` | 0.1.0-preview.6 | 根入口提供默认 UI，`/app`、`/runtime`、`/platform`、`/experimental`、`/emoji` 随包提供 | 使用 EmojiPicker 时启用 `emoji-picker` |
| `maomi-ui-editor` | 0.1.0-preview.6 | 根入口 Editor、DiffView、[EditorToolbar](editor-toolbar.md)，`/rich` 富文本编辑，`/view` Markdown 和 HTML | 分别使用 `editor`、`rich-editor`，只读无需这两项，可选 `highlight`、`math` |
| `maomi-ui-chat` | 0.1.0-preview.6 | 根入口 ChatPanel，`/ai` 引擎，`/protocols` 协议，`/storage` 存储，`/runtime` NSH 集成 | 无额外编辑器特性 |
| `maomi-ui-plot` | 0.1.0-preview.6 | Plot、Bar、Line | `plot` |
| `maomi-ui-video` | 0.1.0-preview.6 | Video、canMountVideo | `media` |
| `maomi-ui-shader` | 0.1.0-preview.6 | Shader、canMountShader | `shader` |
| `maomi-ui-webview` | 0.1.0-preview.6 | WebView、canMountWebView，`/browser` 提供 BrowserTabs、BrowserAddressBar、BrowserViewport 和 createBrowser，`/bridge` 提供[网页与 Rust 双向调用](../examples/webview-rust/README.md) | `webview` |
| `maomi-ui-terminal` | 0.1.0-preview.6 | Terminal、canMountTerminal | `term` |
| `maomi-ui-designs` | 0.1.0-preview.6 | 通用交互组件与过渡，`/desktop` 工具套件、`/glass` 玻璃、`/fade` 淡入淡出、`/aurora` 极光、`/paper` 纸墨 | 无额外特性 |

### 从独立包迁移到合并版

从应用清单删除下表中的旧包，添加相应的新包。只在 `dependencies` 中声明包名，子入口只出现在导入语句中。用 `nsh check` 重新生成锁文件。旧包名未提供转发入口。

| 原导入 | 新导入 | 所需包 |
| --- | --- | --- |
| `maomi-ui-emoji` | `maomi-ui/emoji` | 仅主包 |
| `maomi-ui-rich-editor` | `maomi-ui-editor/rich` | 编辑器包 |
| `maomi-ui-text-view` | `maomi-ui-editor/view` | 编辑器包 |
| `maomi-ai` | `maomi-ui-chat/ai` | 聊天包 |
| `maomi-ai/protocols`、`maomi-ai/storage` | `maomi-ui-chat/protocols`、`maomi-ui-chat/storage` | 聊天包 |

代码编辑、默认聊天界面和 NSH 会话绑定仍从 `maomi-ui-editor`、`maomi-ui-chat` 和 `maomi-ui-chat/runtime` 导入。应用自行绘制对话界面时，可只使用引擎和协议入口。包管理器仍解析主包依赖。聊天面板直接使用宿主的 Markdown 视图，应用无需再为它安装编辑器。

### 视觉扩展本地预览

按下节的方法生成并解压 ZIP。基础的淡入、上浮、侧滑、缩放和布局换序只需主包。下例从同一个设计集中组合玻璃面板、过渡和收藏按钮。只要主包和设计集，无需添加宿主特性。

```json
{
  "dependencies": {
    "maomi-ui": { "version": "=0.1.0-preview.6", "path": "../maomi-ui" },
    "maomi-ui-designs": { "version": "=0.1.0-preview.6", "path": "../maomi-ui-designs" }
  }
}
```

```tsx
import { Text } from "nsh";
import { GlassSurface } from "maomi-ui-designs/glass";
import { MotionSwitch, FavoriteButton } from "maomi-ui-designs";

export function Forecast(props: { city: string }) {
  return (
    <GlassSurface tone="dark" blur={22} style={{ padding: 20 }}>
      <MotionSwitch value={props.city} preset="push"
        render={city => <Text style={{ color: "#ffffff" }}>{city}</Text>} />
      <FavoriteButton label="收藏此面板" />
    </GlassSurface>
  );
}
```

切换城市时只有文字移动，面板和收藏状态保留。若要整张卡片进退场，可以把 `GlassSurface` 放到 `render` 里面。极光与纸墨分别从 `maomi-ui-designs/aurora` 和 `maomi-ui-designs/paper` 导入。

之前使用本地预览包的项目，删除 `maomi-ui-widgets`、`maomi-ui-motion`、`maomi-ui-glass` 三个依赖并安装设计集。通用组件、行为和过渡均从包根导入，玻璃组件从 `/glass` 导入，`WidgetProvider`、`WidgetDesign`、`useWidgetDesign` 分别更名为 `DesignProvider`、`DesignPreset`、`useDesign`。旧样式键改为 `designs.<组件名>`，建议使用组件的 `.styles()` 接口。

### 让套件影响已有页面

```tsx
import { ThemeProvider, Button, Dialog } from "maomi-ui";
import { desktopTools } from "maomi-ui-designs/desktop";
import { liquidGlass } from "maomi-ui-designs/glass";
import { softFade } from "maomi-ui-designs/fade";

export function Example() {
  return (
    <ThemeProvider kits={[desktopTools, liquidGlass, softFade]}>
      <Button label="收藏" />
      <Dialog title="预览" defaultOpen />
    </ThemeProvider>
  );
}
```

只安装或导入套件不会改变现有页面。挂载时按数组顺序应用样式、内容模板和过渡默认值，后面的同名设置优先。组件显式参数优先于套件默认值。缩小 `ThemeProvider` 的范围可以让同一窗口内的其他区域继续沿用原配置。运行 `nsh run cases/kits-case.tsx` 查看三个套件组合的个人工具箱。

### 使用离线扩展包

在仓库根目录运行 `./scripts/verify-package.ps1 -Extensions -Targets headless,windows,web`，从 `output/verification/package` 选择需要的 ZIP。例如编辑器的文件名是 `maomi-ui-editor-0.1.0-preview.6.zip`。解压后各包与核心目录并列。

例如通过本地 ZIP 使用终端时，在应用的 `nsh.json` 中合并以下内容。保留已有特性和依赖。

```json
{
  "features": ["term"],
  "dependencies": {
    "maomi-ui": { "version": "=0.1.0-preview.6", "path": "../maomi-ui" },
    "maomi-ui-terminal": { "version": "=0.1.0-preview.6", "path": "../maomi-ui-terminal" }
  }
}
```

```tsx
import { Text } from "nsh";
import { PlatformGate } from "maomi-ui/platform";
import { Terminal, canMountTerminal } from "maomi-ui-terminal";

export function LocalLog() {
  return <PlatformGate feature={canMountTerminal} fallback={<Text>Local log</Text>}
    render={() => <Terminal accessibilityLabel="Local log" style={{ height: 120 }}
      ref={ref => ref.write("Local log")} />} />;
}
```

这个示例只写本地缓冲区，不启动 Shell。只用 WebView 时，将清单中两处 `maomi-ui-terminal` 改为 `maomi-ui-webview`，将 `term` 改为 `webview`。用 `feature={canMountWebView}` 处理异步预检，挂载后仍要通过 `onError={fail}` 处理缺少引擎等错误。只授予应用需要的网页访问范围。离线示例关闭 JavaScript，禁止 HTTP 和 HTTPS 导航。

NSH 的预编译宿主可能包含全部特性，拆分源码不保证可执行文件缩小。使用裁剪宿主时保留实际导入的特性，缺少 `term` 等模块可能在导入时就失败。各扩展的最小应用见仓库的 `examples/extensions/<短名>.tsx`。运行视频示例时，将 `cases/media/dawn.mp4` 放到入口文件旁。

### 从 preview.2 或 preview.3 迁移

把控件与对应类型一同导入新入口。同时使用草稿编辑、差异对比与文档阅读时可这样导入。只读文档项目保留最后一条导入即可。

```tsx
import { Editor, DiffView, type DiffStats } from "maomi-ui-editor";
import { TextView } from "maomi-ui-editor/view";
```

原 `maomi-ui/plot` 改为 `maomi-ui-plot`。原 `maomi-ui/experimental` 保留 DockArea、Carousel 和 ColorPicker 系列。RichEditor 和 EmojiPicker 分别从 `maomi-ui-editor/rich` 和 `maomi-ui/emoji` 导入。平台入口保留窗口、托盘、菜单、导航、滚动条与 Canvas。

原 `feature="Video"` 迁移为 `feature={canMountVideo}`。Shader、WebView、Terminal 也按上表传入探测函数，禁用时可跳过探测。单独判断时调用 `canMountShader()` 或 `await canMountWebView()`。预检通过仍需要处理视频和网页的运行时错误。

旧代码可改用 `maomi-ui-0.1.0-legacy.6.zip`。在新目录解压，依赖指向其中的 `maomi-ui` 并锁定 `=0.1.0-legacy.6`。兼容版保留原九组控件，并恢复原四个子入口与字符串预检。兼容版和普通版二选一，避免同名包覆盖。兼容入口计划保留到 0.2.x 结束。仅普通版随附消费模板。

## 用模板验证两页流程

1. 进入设置，直接保存会提示填写经办人。输入 Lin，启用紧凑布局并保存。中号按钮高度从 32 降至 28，订单页也显示 Lin。
2. 在订单中输入 `102`，选中 PO-102 并点发货。核对经办人和客户，按 Escape 取消。再次发货并确认，状态变为已发货。切回设置再返回，仍可看到更新后的订单。搜索也支持客户名，例如 `松涛 STUDIO`。
3. 在消费者目录运行 `nsh test --target windows` 或 `nsh test --target web`。七个测试覆盖运行时与应用入口、模块页面组合、核心与扩展隔离、最小窗口、初始焦点、表单校验与密度、筛选和发货确认。

设置页用 `<TextField autoFocus ... />` 请求初始焦点。打开模板后直接按 Enter，空的经办人栏应显示“请填写经办人”。独立桌面子窗还需要主动激活窗口，部分宿主需要先按一次 Tab 进入首个字段。

| 模板 | 可替换的部分 |
| --- | --- |
| `App.tsx` | 主 Window、ThemeProvider、页面切换和会话状态。桌面子窗按能力使用 `canMount("Window")` 与 `WindowAdapter`，Web 可改用页内对话框 |
| `Page.tsx` | 页面标题、内容槽和主题间距 |
| `SettingsPage.tsx` | Form 的校验及提交、FormField 绑定、草稿和保存回调 |
| `OrdersPage.tsx` | SearchBox、按订单 ID 维护选择的 DataTable、激活与发货回调 |
| `ShipDialog.tsx` | 受控 Dialog、确认和取消。仅确认触发发货 |

设置和订单只保存在当前窗口的内存中。离开设置会丢弃未保存的修改。真实应用接入存储和接口时需自行处理校验、失败、重试与并发。NSH 0.8.1 中表格可能在切页后继续接收按键，模板在页面退出时调用 `blur()`，在筛选或打开对话框前调用 `select(null)` 和 `blur()`，由业务层保留目标订单 ID。

## 从旧仓库导入迁移

| 原用法 | 预览包入口 | 支持范围 |
| --- | --- | --- |
| `../src/framework` 下的表单、表格、导航、反馈、主题和语言 | `maomi-ui` | 显式列出的组件、类型和辅助函数，完整清单在包内 `index.ts` |
| 原根入口的 `WindowAdapter`、`WindowAdapterProps`、`WindowCloseReason`，以及 `../src/framework/platform` | `maomi-ui/platform` | Window、Tray、Canvas 等宿主能力需按平台检查，预检成功仍可能缺少编解码器或系统服务 |
| `../src/framework/editing` | `maomi-ui-editor`、`maomi-ui-editor/view` | 同一包内按需导入 |
| `../src/framework/plot` | `maomi-ui-plot` | Plot 需提供文字摘要，其余图元按宿主能力使用 |
| `../src/framework/experimental` | `maomi-ui/experimental` | DockArea、Carousel、ColorPicker 系列，契约可能变化 |

例如将原先同一条语句里的 Button 与 WindowAdapter 拆开导入。不要把业务页面、Store、示例或包内相对路径当作公开接口。

```tsx
import { Button, type ButtonProps } from "maomi-ui";
import { canMount, WindowAdapter, type WindowAdapterProps } from "maomi-ui/platform";
```

使用裁剪版 NSH 时需在构建前保留要导入的特性。Windows 和 Web 开发宿主可能报告忽略 Tokens。键盘自动化不覆盖真实读屏、系统输入法或多屏 DPI 验收。macOS、Linux 和移动端暂无本预览包的设备验证结论。
